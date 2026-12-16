import http.server
import json
import os
import re
import shutil
import subprocess
import urllib.parse
import urllib.request
import uuid
import wave
import math
import struct

PORT = 8000
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")
VOICES_DIR = os.path.join(BASE_DIR, "voices")
OUTPUT_DIR = os.path.join(BASE_DIR, "outputs")

os.makedirs(STATIC_DIR, exist_ok=True)
os.makedirs(VOICES_DIR, exist_ok=True)
os.makedirs(OUTPUT_DIR, exist_ok=True)


def parse_multipart(headers, body):
    """シンプルなmultipart/form-dataパーサー"""
    content_type = headers.get("Content-Type", "")
    match = re.search(r"boundary=([^\s;]+)", content_type)
    if not match:
        return {}, {}
    boundary = match.group(1).strip('"').encode("utf-8")
    parts = body.split(b"--" + boundary)
    fields = {}
    files = {}

    for part in parts[1:]:
        if part.startswith(b"--") or not part.strip():
            continue
        header_end = part.find(b"\r\n\r\n")
        if header_end == -1:
            continue
        raw_headers = part[:header_end].decode("utf-8", errors="ignore")
        content = part[header_end + 4 :]
        if content.endswith(b"\r\n"):
            content = content[:-2]

        name_match = re.search(r'name="([^"]+)"', raw_headers)
        if not name_match:
            continue
        field_name = name_match.group(1)
        filename_match = re.search(r'filename="([^"]+)"', raw_headers)

        if filename_match:
            files[field_name] = {
                "filename": os.path.basename(filename_match.group(1)),
                "content": content,
            }
        else:
            fields[field_name] = content.decode("utf-8", errors="ignore")
    return fields, files


def send_to_colab_extract(colab_url, voice_name, filename, file_bytes, out_wav_path):
    """Colab側のAPIに動画/音声を送信し、Demucsで分離されたボーカルWAVを受け取る"""
    boundary = f"----WebKitFormBoundary{uuid.uuid4().hex}"
    body = (
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="name"\r\n\r\n'
        f"{voice_name}\r\n"
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="file"; filename="{filename}"\r\n'
        f"Content-Type: application/octet-stream\r\n\r\n"
    ).encode("utf-8") + file_bytes + f"\r\n--{boundary}--\r\n".encode("utf-8")

    url = colab_url.rstrip("/") + "/api/extract_voice"
    req = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=300) as resp:
        with open(out_wav_path, "wb") as f:
            f.write(resp.read())


def extract_voice_with_ffmpeg(input_path, output_wav_path):
    """FFmpegを使って動画・音楽から音声を抽出し、モノラル44.1kHzのWAVに整形する"""
    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        input_path,
        "-vn",
        "-acodec",
        "pcm_s16le",
        "-ar",
        "44100",
        "-ac",
        "1",
        "-af",
        "highpass=f=80,lowpass=f=8000,loudnorm",
        output_wav_path,
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def synthesize_singing(voice_wav_path, notes, output_wav_path):
    """
    登録された声のWAVをベースに、指定された音階(MIDIノート番号)・長さ・歌詞に合わせて
    ピッチを調整して繋ぎ合わせた簡易歌声WAVを生成する
    """
    sample_rate = 44100
    with wave.open(voice_wav_path, "rb") as wf:
        n_frames = wf.getnframes()
        raw_data = wf.readframes(n_frames)
        src_samples = struct.unpack(f"<{n_frames}h", raw_data)

    # 無音部分をスキップして声がある開始位置を探す
    start_idx = 0
    for i, s in enumerate(src_samples):
        if abs(s) > 500:
            start_idx = i
            break
    voice_segment = src_samples[start_idx : start_idx + sample_rate * 2]
    if len(voice_segment) < sample_rate // 4:
        voice_segment = src_samples

    out_samples = []
    # 基準ピッチをC4 (MIDI 60 = 約261.63Hz) と仮定して再生速度でピッチ変更
    for note in notes:
        midi = note.get("midi", 60)
        duration = float(note.get("duration", 0.5))
        ratio = 2.0 ** ((midi - 60) / 12.0)
        target_len = int(sample_rate * duration)

        for i in range(target_len):
            src_pos = int(i * ratio) % len(voice_segment)
            val = voice_segment[src_pos]
            # 音の立ち上がりと終わりを滑らかにするエンベロープ
            env = 1.0
            fade = min(int(sample_rate * 0.03), target_len // 4)
            if fade > 0:
                if i < fade:
                    env = i / fade
                elif i > target_len - fade:
                    env = (target_len - i) / fade
            out_samples.append(int(val * env))

    with wave.open(output_wav_path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(struct.pack(f"<{len(out_samples)}h", *out_samples))


class AppHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/":
            self.path = "/static/index.html"
            return super().do_GET()
        elif parsed.path == "/api/voices":
            voices = [
                f[:-4] for f in os.listdir(VOICES_DIR) if f.endswith(".wav")
            ]
            self.send_json(200, {"voices": voices})
        elif parsed.path.startswith("/outputs/"):
            return super().do_GET()
        else:
            return super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        content_length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(content_length)

        if parsed.path == "/api/upload_voice":
            fields, files = parse_multipart(self.headers, body)
            voice_name = fields.get("name", "").strip()
            colab_url = fields.get("colab_url", "").strip()
            file_info = files.get("file")

            if not voice_name or not file_info:
                self.send_json(400, {"error": "名前とファイルを入力してください"})
                return

            safe_name = re.sub(r'[\\/*?:"<>|]', "_", voice_name)
            temp_path = os.path.join(VOICES_DIR, f"temp_{uuid.uuid4().hex}_{file_info['filename']}")
            wav_path = os.path.join(VOICES_DIR, f"{safe_name}.wav")

            try:
                if colab_url:
                    temp_colab_wav = wav_path + ".colab.wav"
                    send_to_colab_extract(
                        colab_url, safe_name, file_info["filename"], file_info["content"], temp_colab_wav
                    )
                    extract_voice_with_ffmpeg(temp_colab_wav, wav_path)
                    if os.path.exists(temp_colab_wav):
                        os.remove(temp_colab_wav)
                    self.send_json(200, {"message": f"「{safe_name}」をColab AI（高精度分離）で登録しました！", "name": safe_name})
                else:
                    with open(temp_path, "wb") as f:
                        f.write(file_info["content"])
                    extract_voice_with_ffmpeg(temp_path, wav_path)
                    self.send_json(200, {"message": f"「{safe_name}」を登録しました！", "name": safe_name})
            except Exception as e:
                self.send_json(500, {"error": f"音声抽出に失敗しました: {str(e)}"})
            finally:
                if os.path.exists(temp_path):
                    os.remove(temp_path)

        elif parsed.path == "/api/sing":
            try:
                data = json.loads(body.decode("utf-8"))
                voice_name = data.get("voice")
                notes = data.get("notes", [])
                voice_wav = os.path.join(VOICES_DIR, f"{voice_name}.wav")

                if not os.path.exists(voice_wav):
                    self.send_json(404, {"error": "選択された声が見つかりません"})
                    return
                if not notes:
                    self.send_json(400, {"error": "音符を1つ以上入力してください"})
                    return

                out_filename = f"song_{uuid.uuid4().hex[:8]}.wav"
                out_path = os.path.join(OUTPUT_DIR, out_filename)
                synthesize_singing(voice_wav, notes, out_path)
                self.send_json(200, {"url": f"/outputs/{out_filename}"})
            except Exception as e:
                self.send_json(500, {"error": f"生成に失敗しました: {str(e)}"})
        else:
            self.send_json(404, {"error": "Not Found"})

    def send_json(self, status, data):
        payload = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)


if __name__ == "__main__":
    os.chdir(BASE_DIR)
    print(f"🎤 歌声アプリを起動しました: http://localhost:{PORT}")
    server = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), AppHandler)
    server.serve_forever()
