/* ==========================================================================
   英語バトル EIGO QUEST - 長文読解データ (reading.js)
   高校受験レベルのオリジナル英文と設問(選択式・正誤・記述式)。
   ========================================================================== */
(function (root) {
  'use strict';

  var PASSAGES = [
    {
      id: 'school-trip',
      title: 'A Special School Trip',
      titleJa: '特別な修学旅行',
      level: 1,
      body: "Last month, our class went to Kyoto for a school trip. We visited many temples and learned about Japanese history. On the first day, we walked around an old temple with a beautiful garden. Our teacher told us that the temple was more than five hundred years old. I was very surprised to hear that.\n\nOn the second day, we tried on kimonos and took pictures together. It was a lot of fun. In the evening, we ate dinner with our host families. They were very kind to us, and we talked about our schools and hobbies. I was nervous at first, but I enjoyed talking with them in English and Japanese.\n\nThis trip taught me that traveling is a great way to learn new things. I want to visit Kyoto again someday with my family.",
      questions: [
        { type: 'mc', q: 'Where did the class go for the school trip?', choices: ['Tokyo', 'Kyoto', 'Osaka', 'Nara'], answer: 1 },
        { type: 'mc', q: 'How old is the temple they visited?', choices: ['About 50 years old', 'About 100 years old', 'More than 500 years old', 'More than 1000 years old'], answer: 2 },
        { type: 'tf', q: 'The students tried on kimonos on the second day.', answer: true },
        { type: 'tf', q: 'The writer did not enjoy talking with the host family.', answer: false },
        { type: 'short', q: '筆者はこの旅行から何を学びましたか。日本語で答えなさい。', accept: ['旅行は新しいことを学ぶ良い方法だということ', '旅は新しいことを学ぶ良い方法だということ', '旅行することが新しいことを学ぶ良い方法だということ'] }
      ]
    },
    {
      id: 'environment',
      title: 'Small Actions for the Environment',
      titleJa: '環境のための小さな行動',
      level: 2,
      body: "Many people think that protecting the environment is difficult. However, there are many small things that we can do every day. For example, we can turn off the lights when we leave a room. We can also use our own bags when we go shopping, instead of getting new plastic bags.\n\nAt my school, we started a recycling project last year. Students bring old newspapers and cans to school once a month. We also stopped using plastic straws in the cafeteria. At first, some students did not like the new rules. But after a few months, everyone got used to them, and now most students are happy to help.\n\nOur teacher says that if every person does a little, the effect will be very large. I believe that small actions can change the world. What can you do today to help the environment?",
      questions: [
        { type: 'mc', q: 'What did the school start last year?', choices: ['A sports club', 'A recycling project', 'A cooking class', 'A music festival'], answer: 1 },
        { type: 'mc', q: 'What did the school stop using in the cafeteria?', choices: ['Plates', 'Chopsticks', 'Plastic straws', 'Plastic bags'], answer: 2 },
        { type: 'tf', q: 'All the students liked the new rules from the beginning.', answer: false },
        { type: 'tf', q: 'The teacher believes small actions can have a large effect.', answer: true },
        { type: 'short', q: '環境のために私たちが毎日できる小さなことの例を1つ、本文中から日本語で書きなさい。', accept: ['部屋を出るときに電気を消す', '買い物のときに自分の袋を使う', '電気を消すこと', 'マイバッグを使うこと'] }
      ]
    },
    {
      id: 'robot-future',
      title: 'Robots in Our Future',
      titleJa: '未来のロボット',
      level: 2,
      body: "Technology is changing very fast. Twenty years ago, few people had smartphones. Today, robots are becoming a part of our daily lives. Some robots can clean our houses, and others can help doctors in hospitals. In some restaurants, robots even bring food to the tables.\n\nMy uncle works at a factory where robots build cars. He says that robots can do the same work again and again without getting tired. However, he also says that robots cannot think like humans. They can only do what they are programmed to do.\n\nSome people are afraid that robots will take away jobs from humans. Others believe that robots will create new kinds of jobs instead. I think it is important for us to learn how to work together with robots and technology, because they will be a bigger part of our lives in the future.",
      questions: [
        { type: 'mc', q: 'Where does the writer’s uncle work?', choices: ['A hospital', 'A restaurant', 'A factory', 'A school'], answer: 2 },
        { type: 'mc', q: 'According to the passage, what can robots NOT do?', choices: ['Clean houses', 'Bring food', 'Think like humans', 'Build cars'], answer: 2 },
        { type: 'tf', q: 'The writer thinks robots will only take away jobs.', answer: false },
        { type: 'short', q: 'おじが働く工場でロボットは何をしていますか。日本語で答えなさい。', accept: ['車を作っている', '車を組み立てている', '自動車を作っている'] }
      ]
    },
    {
      id: 'friendship',
      title: 'A New Friend from Australia',
      titleJa: 'オーストラリアからの新しい友達',
      level: 1,
      body: "When I was in the seventh grade, a new student came to our class from Australia. Her name was Emily. She could not speak Japanese well, so she looked lonely at first. I wanted to talk to her, but I was afraid that my English was not good enough.\n\nOne day, I saw Emily reading a comic book in the library. It was one of my favorite comic books, too! I decided to talk to her about it. We started talking little by little, and soon we became good friends. She taught me many English words, and I taught her some Japanese.\n\nAfter one year, Emily went back to Australia. We still send messages to each other every week. She told me that I should not be afraid of making mistakes when I speak English. Thanks to her, I am not afraid to talk to people from other countries anymore.",
      questions: [
        { type: 'mc', q: 'Where did the writer first talk to Emily?', choices: ['In the classroom', 'In the library', 'At the station', 'At Emily’s house'], answer: 1 },
        { type: 'mc', q: 'What did the writer and Emily have in common?', choices: ['The same birthday', 'The same comic book', 'The same teacher', 'The same country'], answer: 1 },
        { type: 'tf', q: 'Emily still lives in Japan now.', answer: false },
        { type: 'short', q: 'エミリーは筆者にどんなアドバイスをしましたか。日本語で答えなさい。', accept: ['英語を話すときに間違いを恐れるべきではないということ', '間違いを恐れずに話すべきだということ', '間違えることを恐れなくていいということ'] }
      ]
    },
    {
      id: 'health-sleep',
      title: 'Sleep and Your Health',
      titleJa: '睡眠と健康',
      level: 2,
      body: "Do you sleep enough every night? Many junior high school students in Japan do not get enough sleep because they are busy with homework, club activities, and smartphones. However, sleep is very important for both our bodies and our minds.\n\nWhen we sleep, our brains organize the things we learned during the day. This helps us remember information for tests. Sleep also helps our bodies grow and stay healthy. Doctors say that students of our age should sleep for about eight or nine hours every night.\n\nIf you want to sleep better, try not to use your smartphone right before bed. The light from the screen can make it harder to fall asleep. Instead, you can read a book or listen to quiet music. Getting enough sleep will help you study better and feel happier during the day.",
      questions: [
        { type: 'mc', q: 'How many hours of sleep do doctors recommend for junior high school students?', choices: ['5 to 6 hours', '6 to 7 hours', '8 to 9 hours', '10 to 11 hours'], answer: 2 },
        { type: 'mc', q: 'What does the passage say can make it harder to fall asleep?', choices: ['Reading a book', 'Listening to music', 'The light from a smartphone', 'Drinking water'], answer: 2 },
        { type: 'tf', q: 'Sleep helps our brains organize what we learned during the day.', answer: true },
        { type: 'short', q: '睡眠がよく取れないとき、寝る前に何をするとよいと本文で提案されていますか。日本語で1つ書きなさい。', accept: ['本を読むこと', '静かな音楽を聞くこと', '本を読む', '静かな音楽を聞く'] }
      ]
    },
    {
      id: 'volunteer',
      title: 'My First Volunteer Experience',
      titleJa: '初めてのボランティア体験',
      level: 2,
      body: "Last summer, I joined a volunteer activity for the first time. My club members and I cleaned a park near our school every Saturday morning. At first, I thought it would be boring, but I was wrong.\n\nWe picked up trash, cut the grass, and planted flowers together. While we were working, we talked with other volunteers, including elderly people from the community. One elderly man told me stories about the town when he was young. I learned that the park used to be a rice field many years ago.\n\nAfter a few weeks, the park became much cleaner and more beautiful. Many families started to visit the park with their children. Seeing their happy faces made me feel proud of our work. Now I understand that even small volunteer work can make a community better. I want to continue volunteering in the future.",
      questions: [
        { type: 'mc', q: 'What did the club members do at the park?', choices: ['Play sports', 'Clean the park and plant flowers', 'Build a new building', 'Sell food'], answer: 1 },
        { type: 'mc', q: 'What did the elderly man tell the writer?', choices: ['How to plant flowers', 'Stories about the town in the past', 'How to clean a park', 'About his family'], answer: 1 },
        { type: 'tf', q: 'The writer thought volunteering would be boring, and it really was.', answer: false },
        { type: 'short', q: '公園はきれいになった後、どのように変化しましたか。日本語で書きなさい。', accept: ['多くの家族が子どもと訪れるようになった', '家族連れが多く訪れるようになった', '多くの人が訪れるようになった'] }
      ]
    },
    {
      id: 'japanese-food',
      title: 'Washoku Around the World',
      titleJa: '世界に広がる和食',
      level: 2,
      body: "Have you ever eaten sushi outside Japan? In recent years, Japanese food, or washoku, has become very popular around the world. You can find sushi restaurants in almost every big city, from New York to Paris.\n\nWashoku is not only delicious but also healthy. It usually includes rice, fish, and many kinds of vegetables. In 2013, washoku was added to the UNESCO Intangible Cultural Heritage list. This means that washoku is now recognized as an important part of world culture, not just Japanese culture.\n\nHowever, some foreign chefs make sushi in different ways. For example, some restaurants put cream cheese or fruit in their sushi rolls. Japanese people sometimes feel surprised by these new styles, but many also think it is interesting that other countries enjoy creating their own kinds of washoku. Food can connect people from different cultures in a wonderful way.",
      questions: [
        { type: 'mc', q: 'When was washoku added to the UNESCO list?', choices: ['2003', '2008', '2013', '2018'], answer: 2 },
        { type: 'mc', q: 'What do some foreign chefs put in their sushi rolls?', choices: ['Only fish', 'Cream cheese or fruit', 'Only rice', 'Chocolate'], answer: 1 },
        { type: 'tf', q: 'Washoku is recognized as an important part of world culture.', answer: true },
        { type: 'short', q: '和食とはどのような食べ物か、本文の内容を日本語で説明しなさい。', accept: ['米、魚、野菜を多く含むおいしくて健康的な食べ物', 'ご飯や魚、野菜が多く含まれる健康的な食べ物'] }
      ]
    },
    {
      id: 'space-dream',
      title: 'Reaching for the Stars',
      titleJa: '星をめざして',
      level: 3,
      body: "When I was a small child, my grandfather showed me the stars through a telescope for the first time. Since that night, I have wanted to become an astronaut. Many people told me that it was an impossible dream, but I never gave up.\n\nTo become an astronaut, you need to study science and mathematics very hard. You also need to be healthy, both in your body and in your mind. Astronauts must work together with people from many different countries, so learning foreign languages is also important.\n\nLast year, I had a chance to visit a space center and talk with a real astronaut. She told me, “It is not easy, but if you keep trying, you can achieve anything.” Her words gave me courage. Now, I study every day so that one day I can travel to space and see the Earth from far away. I believe that dreams can come true if we work hard enough.",
      questions: [
        { type: 'mc', q: 'Who first showed the writer the stars?', choices: ['Her mother', 'Her teacher', 'Her grandfather', 'An astronaut'], answer: 2 },
        { type: 'mc', q: 'Why is learning foreign languages important for astronauts, according to the passage?', choices: ['To read science books', 'To work with people from many countries', 'To talk with their families', 'To travel around the world'], answer: 1 },
        { type: 'tf', q: 'The astronaut told the writer that becoming an astronaut is very easy.', answer: false },
        { type: 'short', q: '宇宙飛行士になるために必要なことを、本文から1つ日本語で答えなさい。', accept: ['科学と数学を一生懸命勉強すること', '体と心の両方が健康であること', '外国語を学ぶこと'] }
      ]
    },
    {
      id: 'city-vs-country',
      title: 'City Life or Country Life?',
      titleJa: '都会の生活か田舎の生活か',
      level: 3,
      body: "My family moved from Tokyo to a small town in the countryside two years ago. Before moving, I was very worried because I thought country life would be boring. I was wrong about many things.\n\nIn the city, everything was convenient. There were many stores, and trains came every few minutes. However, it was often crowded and noisy. In the countryside, there are fewer stores, and I sometimes have to wait a long time for a bus. On the other hand, the air is clean, and I can see beautiful mountains from my window every morning.\n\nAt school, I made new friends who taught me how to grow vegetables and how to fish in the river. My grandmother, who has lived in this town her whole life, says that people in the countryside help each other more than people in big cities.\n\nBoth city life and country life have good points and bad points. I have learned that happiness does not only come from convenience. It also comes from nature and from the people around us.",
      questions: [
        { type: 'mc', q: 'How did the writer feel before moving to the countryside?', choices: ['Excited', 'Worried', 'Angry', 'Proud'], answer: 1 },
        { type: 'mc', q: 'What did the writer’s new friends teach him or her?', choices: ['How to cook', 'How to grow vegetables and fish', 'How to drive a car', 'How to use a computer'], answer: 1 },
        { type: 'tf', q: 'The writer thinks city life is always better than country life.', answer: false },
        { type: 'short', q: '筆者は幸せとは何から来ると学びましたか。日本語で書きなさい。', accept: ['便利さだけでなく自然や周りの人々からも来るということ', '自然と周りの人々から来るということ'] }
      ]
    },
    {
      id: 'communication-tech',
      title: 'How We Talk to Each Other Now',
      titleJa: '今、私たちはどのようにコミュニケーションを取るか',
      level: 2,
      body: "Fifty years ago, if you wanted to talk to a friend who lived far away, you had to write a letter or make a phone call. Today, we can send a message and get an answer in just a few seconds. Technology has changed the way we communicate very quickly.\n\nSmartphones and computers make it easy to stay in touch with friends and family, even when they live in other countries. We can also make video calls and see each other’s faces while talking. This is especially useful for students who study abroad and miss their families.\n\nHowever, some people say that we are losing something important. When we only send short messages, we may not share our true feelings as well as we do when we talk face to face or write a long letter. I think it is important to use technology wisely and to also spend time talking with people in person.",
      questions: [
        { type: 'mc', q: 'What did people have to do fifty years ago to talk to a friend far away?', choices: ['Send an email', 'Write a letter or make a phone call', 'Use a video call', 'Send a text message'], answer: 1 },
        { type: 'mc', q: 'What is one worry mentioned in the passage about short messages?', choices: ['They cost too much money', 'They take too long to send', 'We may not share our true feelings well', 'They are difficult to write'], answer: 2 },
        { type: 'tf', q: 'The writer thinks we should stop using technology completely.', answer: false },
        { type: 'short', q: '短いメッセージだけでやり取りすることの心配な点は何ですか。日本語で書きなさい。', accept: ['本当の気持ちをうまく伝えられないかもしれないこと', '気持ちを十分に伝えられないこと'] }
      ]
    },
    {
      id: 'animal-shelter',
      title: 'A Second Chance for Animals',
      titleJa: '動物たちのセカンドチャンス',
      level: 2,
      body: "There is an animal shelter near my house that takes care of dogs and cats that do not have homes. Last spring, my family and I visited the shelter and decided to adopt a small dog. We named her Momo.\n\nBefore we could take Momo home, the staff at the shelter taught us many things. They explained that dogs need daily walks, healthy food, and a lot of love. They also told us that some animals at the shelter had been left by their owners, so it takes time for these animals to trust people again.\n\nAt first, Momo was very shy and hid under the table. My little sister spent a lot of time sitting near her quietly every day, without forcing Momo to come out. After about two weeks, Momo finally began to play with us. Now, she runs to the door happily whenever we come home. Adopting Momo taught our whole family about patience and kindness.",
      questions: [
        { type: 'mc', q: 'What did the writer’s family decide to do at the shelter?', choices: ['Volunteer every day', 'Adopt a small dog', 'Buy some cat food', 'Build a new shelter'], answer: 1 },
        { type: 'mc', q: 'How did Momo act when she first came to the new home?', choices: ['She was very active', 'She was shy and hid under the table', 'She ran to the door', 'She slept all day'], answer: 1 },
        { type: 'tf', q: 'Momo began to play with the family after about two weeks.', answer: true },
        { type: 'short', q: 'モモを迎えたことで筆者の家族は何を学びましたか。日本語で書きなさい。', accept: ['忍耐と優しさ', '忍耐とやさしさについて学んだ', '辛抱強さと優しさ'] }
      ]
    },
    {
      id: 'part-time-job',
      title: 'Learning from Work Experience',
      titleJa: '職場体験から学んだこと',
      level: 2,
      body: "Every year, second-year students at my school take part in a three-day work experience program. This year, I worked at a small bakery near the station. Before the program, I thought working would be easy, but I learned that it is harder than I expected.\n\nOn the first day, I helped the bakers make bread early in the morning. I had to wake up at five o'clock, which was very difficult for me. The bakers moved quickly and carefully, and I had to learn many new skills in a short time. I also learned how to talk to customers politely at the shop.\n\nOn the last day, the owner of the bakery told me, “Every piece of bread we sell has to be made with care, because customers are trusting us.” Those words stayed in my mind. Through this experience, I learned that every job, even one that looks simple, needs effort and responsibility. I now understand and respect workers more than before.",
      questions: [
        { type: 'mc', q: 'Where did the writer do the work experience program?', choices: ['A restaurant', 'A bakery', 'A hospital', 'A library'], answer: 1 },
        { type: 'mc', q: 'What time did the writer have to wake up?', choices: ['Four o’clock', 'Five o’clock', 'Six o’clock', 'Seven o’clock'], answer: 1 },
        { type: 'tf', q: 'The writer thought working would be easy before the program.', answer: true },
        { type: 'short', q: 'パン屋の店主は筆者にどのような言葉を伝えましたか。日本語で書きなさい。', accept: ['お客さんが信頼してくれているので、心を込めてパンを作らなければならないということ', 'すべてのパンは心を込めて作らなければならないということ'] }
      ]
    },
    {
      id: 'reading-books',
      title: 'Why I Started Reading Books',
      titleJa: '私が読書を始めた理由',
      level: 1,
      body: "I did not like reading books when I was in elementary school. I thought books were boring compared to video games and TV shows. Everything changed when my teacher gave our class a novel to read during summer vacation.\n\nThe story was about a boy who traveled to different countries and met many interesting people. I became so interested in the story that I finished the whole book in three days. After that, I started visiting the school library every week to find new books.\n\nNow, reading is one of my favorite hobbies. Books can take me to places I have never been and teach me about people's feelings. I have also learned many new words from books, which has helped me with my English studies. If you have not found a book you like yet, I hope you will find one soon. It might change your life, just like it changed mine.",
      questions: [
        { type: 'mc', q: 'What did the writer think about books before reading the novel?', choices: ['They were interesting', 'They were boring', 'They were too short', 'They were expensive'], answer: 1 },
        { type: 'mc', q: 'How long did it take the writer to finish the novel?', choices: ['One day', 'Three days', 'One week', 'One month'], answer: 1 },
        { type: 'tf', q: 'Reading books has helped the writer with English studies.', answer: true },
        { type: 'short', q: '読書は筆者にとってどのようなものになりましたか。日本語で書きなさい。', accept: ['お気に入りの趣味の一つ', '大好きな趣味'] }
      ]
    },
    {
      id: 'club-activity',
      title: 'Our Brass Band’s Big Concert',
      titleJa: '吹奏楽部の大きな演奏会',
      level: 2,
      body: "I have been a member of the brass band club since I entered junior high school. I play the trumpet. Practicing every day after school was hard at first, and I sometimes wanted to quit. My fingers hurt, and I could not play the right notes.\n\nLast month, our club had a big concert at the city hall. We had practiced for this concert for six months. The night before the concert, I was so nervous that I could not sleep well. When I stood on the stage and saw many people in the audience, my hands were shaking.\n\nHowever, once we started playing, I forgot about my nervousness and just enjoyed the music with my club members. After the concert, many people, including my parents, told me that our performance was amazing. I felt very proud. I learned that hard work and teamwork can help us achieve something wonderful, even when it seems difficult at first.",
      questions: [
        { type: 'mc', q: 'What instrument does the writer play?', choices: ['The piano', 'The drum', 'The trumpet', 'The guitar'], answer: 2 },
        { type: 'mc', q: 'How long did the club practice for the concert?', choices: ['One month', 'Three months', 'Six months', 'One year'], answer: 2 },
        { type: 'tf', q: 'The writer felt calm the night before the concert.', answer: false },
        { type: 'short', q: '筆者はこの経験から何を学びましたか。日本語で書きなさい。', accept: ['努力とチームワークが素晴らしいことを達成する助けになるということ', '一生懸命努力することと協力することの大切さ'] }
      ]
    }
  ];

  var API = { PASSAGES: PASSAGES };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.EigoReading = API;
})(typeof window !== 'undefined' ? window : globalThis);
