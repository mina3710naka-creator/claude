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
VOICES_DIR = os.path.join(BASE_DIR, "voices")
OUTPUT_DIR = os.path.join(BASE_DIR, "outputs")

os.makedirs(VOICES_DIR, exist_ok=True)
os.makedirs(OUTPUT_DIR, exist_ok=True)

HTML_PAGE = """<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>🎤 声を登録して歌わせるアプリ</title>
  <style>
    body {
      font-family: "Segoe UI", "Hiragino Sans", sans-serif;
      background: #0f172a;
      color: #f8fafc;
      margin: 0;
      padding: 24px;
      display: flex;
      justify-content: center;
    }
    .container { max-width: 820px; width: 100%; }
    h1 { text-align: center; color: #38bdf8; margin-bottom: 24px; }
    .card {
      background: #1e293b;
      border-radius: 12px;
      padding: 20px;
      margin-bottom: 20px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    }
    .card h2 {
      margin-top: 0;
      font-size: 1.2rem;
      color: #7dd3fc;
      border-bottom: 1px solid #334155;
      padding-bottom: 8px;
    }
    label { display: block; margin-top: 12px; margin-bottom: 6px; font-size: 0.9rem; color: #cbd5e1; }
    input[type="text"], input[type="file"], select, input[type="number"] {
      width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #475569;
      background: #0f172a; color: #f8fafc; box-sizing: border-box;
    }
    button {
      margin-top: 14px; padding: 10px 18px; border: none; border-radius: 8px;
      background: #0284c7; color: white; font-weight: bold; cursor: pointer;
    }
    button:hover { background: #0369a1; }
    button.secondary { background: #475569; }
    button.secondary:hover { background: #334155; }
    button.success { background: #059669; width: 100%; font-size: 1.05rem; padding: 12px; }
    button.success:hover { background: #047857; }
    .status { margin-top: 10px; font-size: 0.9rem; color: #34d399; }
    .error { color: #f87171; }
    .note-row { display: flex; gap: 8px; align-items: center; margin-top: 8px; }
    .note-row select, .note-row input { margin-top: 0; }
    .note-row button { margin-top: 0; background: #dc2626; padding: 8px 12px; }
    .note-row button:hover { background: #b91c1c; }
    audio { width: 100%; margin-top: 14px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🎤 声を登録して歌わせるアプリ</h1>
    <div class="card">
      <h2>1. 動画や音楽から声を登録する</h2>
      <label for="colabUrl">Colab AIサーバーURL（任意・高精度なボーカル分離を使う場合）</label>
      <input type="text" id="colabUrl" placeholder="例: https://xxxx.trycloudflare.com （空欄ならPC単体で高速処理）">
      <label for="voiceName">登録する声の名前（例：ともだち、自分）</label>
      <input type="text" id="voiceName" placeholder="名前を入力...">
      <label for="voiceFile">動画または音声ファイル（MP4, MP3, WAVなど）</label>
      <input type="file" id="voiceFile" accept="video/*,audio/*">
      <button onclick="uploadVoice()">声を登録する</button>
      <div id="uploadStatus" class="status"></div>
    </div>
    <div class="card">
      <h2>2. ボカロのようにメロディを作って歌わせる</h2>
      <label for="voiceSelect">歌わせる声を選ぶ</label>
      <select id="voiceSelect"></select>
      <div style="margin-top: 14px; display: flex; gap: 8px;">
        <button class="secondary" onclick="addNote(60, 0.5)">＋ 音符を追加</button>
        <button class="secondary" onclick="loadSample()">🎵 サンプル（カエルの歌）を読み込む</button>
      </div>
      <div id="notesContainer" style="margin-top: 10px;"></div>
      <button class="success" onclick="generateSong()">🎶 このメロディで歌わせる！</button>
      <div id="singStatus" class="status"></div>
      <audio id="audioPlayer" controls style="display:none;"></audio>
    </div>
  </div>
  <script>
    const MIDI_NOTES = [
      { midi: 60, name: "ド (C4)" }, { midi: 62, name: "レ (D4)" },
      { midi: 64, name: "ミ (E4)" }, { midi: 65, name: "ファ (F4)" },
      { midi: 67, name: "ソ (G4)" }, { midi: 69, name: "ラ (A4)" },
      { midi: 71, name: "シ (B4)" }, { midi: 72, name: "高いド (C5)" }
    ];
    async function fetchVoices() {
      const res = await fetch("/api/voices");
      const data = await res.json();
      const select = document.getElementById("voiceSelect");
      select.innerHTML = "";
      if (data.voices.length === 0) {
        const opt = document.createElement("option");
        opt.value = ""; opt.textContent = "（まだ声が登録されていません）";
        select.appendChild(opt);
      } else {
        data.voices.forEach(v => {
          const opt = document.createElement("option");
          opt.value = v; opt.textContent = v;
          select.appendChild(opt);
        });
      }
    }
    async function uploadVoice() {
      const name = document.getElementById("voiceName").value.trim();
      const fileInput = document.getElementById("voiceFile");
      const status = document.getElementById("uploadStatus");
      if (!name || !fileInput.files.length) {
        status.className = "status error";
        status.textContent = "名前とファイルの両方を指定してください。";
        return;
      }
      status.className = "status";
      status.textContent = "音声を抽出して登録中...（数秒かかります）";
      const formData = new FormData();
      formData.append("name", name);
      formData.append("colab_url", document.getElementById("colabUrl").value.trim());
      formData.append("file", fileInput.files[0]);
      try {
        const res = await fetch("/api/upload_voice", { method: "POST", body: formData });
        const data = await res.json();
        if (res.ok) {
          status.textContent = data.message;
          await fetchVoices();
          document.getElementById("voiceSelect").value = data.name;
        } else {
          status.className = "status error";
          status.textContent = data.error || "エラーが発生しました。";
        }
      } catch (e) {
        status.className = "status error";
        status.textContent = "通信エラーが発生しました。";
      }
    }
    function addNote(midi = 60, duration = 0.5) {
      const container = document.getElementById("notesContainer");
      const row = document.createElement("div");
      row.className = "note-row";
      const select = document.createElement("select");
      MIDI_NOTES.forEach(n => {
        const opt = document.createElement("option");
        opt.value = n.midi; opt.textContent = n.name;
        if (n.midi === midi) opt.selected = true;
        select.appendChild(opt);
      });
      const durInput = document.createElement("input");
      durInput.type = "number"; durInput.step = "0.1"; durInput.min = "0.1"; durInput.max = "3.0";
      durInput.value = duration; durInput.style.width = "100px";
      const unit = document.createElement("span");
      unit.textContent = "秒"; unit.style.fontSize = "0.9rem";
      const delBtn = document.createElement("button");
      delBtn.textContent = "削除"; delBtn.onclick = () => row.remove();
      row.appendChild(select); row.appendChild(durInput); row.appendChild(unit); row.appendChild(delBtn);
      container.appendChild(row);
    }
    function loadSample() {
      document.getElementById("notesContainer").innerHTML = "";
      [[60,0.4],[62,0.4],[64,0.4],[65,0.4],[64,0.4],[62,0.4],[60,0.8]].forEach(([m, d]) => addNote(m, d));
    }
    async function generateSong() {
      const voice = document.getElementById("voiceSelect").value;
      const status = document.getElementById("singStatus");
      const audio = document.getElementById("audioPlayer");
      if (!voice) {
        status.className = "status error";
        status.textContent = "先にステップ1で声を登録してください。";
        return;
      }
      const rows = document.querySelectorAll(".note-row");
      const notes = Array.from(rows).map(r => ({
        midi: parseInt(r.querySelector("select").value, 10),
        duration: parseFloat(r.querySelector("input").value)
      }));
      if (notes.length === 0) {
        status.className = "status error";
        status.textContent = "音符を1つ以上追加してください。";
        return;
      }
      status.className = "status";
      status.textContent = "歌声を作成中...";
      try {
        const res = await fetch("/api/sing", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ voice, notes })
        });
        const data = await res.json();
        if (res.ok) {
          status.textContent = "✅ 完成しました！下のプレイヤーで再生できます。";
          audio.src = data.url + "?t=" + Date.now();
          audio.style.display = "block";
          audio.play();
        } else {
          status.className = "status error";
          status.textContent = data.error || "生成に失敗しました。";
        }
      } catch (e) {
        status.className = "status error";
        status.textContent = "通信エラーが発生しました。";
      }
    }
    fetchVoices();
    loadSample();
  </script>
</body>
</html>"""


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
            payload = HTML_PAGE.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return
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
