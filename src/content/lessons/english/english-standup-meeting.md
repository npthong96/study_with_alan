---
title: "The Morning Stand-up: a Bug, a Demo and a Deadline"
description: "A daily conversation in an AI office: a team talks about a looping agent, an early demo and a code review. With vocabulary in English and Vietnamese, grammar notes and a short exam."
date: 2026-12-16
topic: "English Reading"
num: 1
kind: "reading"
tags:
  - "English Reading"
readingTime: 10
intro: "It is Wednesday, 9:15 a.m. A small team is building an AI agent that answers customer questions. Four people meet for the daily <strong>stand-up</strong>, a short meeting where everyone says what they did, what they will do, and what is blocking them. Read the conversation once without stopping, then study the words and grammar, and read it again."
objectives:
  - "Follow a natural stand-up conversation in a software and AI team."
  - "Understand and use 16 common office words and phrases."
  - "Recognize six difficult grammar patterns and use them at work."
quiz:
  - question: "Why did the agent keep calling the same tool?"
    options:
      - "The GPU server was down for maintenance"
      - "Khoi had changed the code without a review"
      - "The tool returned an empty list, so the model assumed there was an error"
      - "The customer sent the same question many times"
      - "The limit of eight steps was too high"
    answer: 2
    explanation: "Alan says the tool returned an empty list when it found nothing, so the model assumed that something had gone wrong and tried again. The limit of eight steps was added later, as part of the fix."
  - question: "What does the team decide to do about the demo?"
    options:
      - "Show only the order tracking part on Thursday"
      - "Cancel it and write to the customer"
      - "Show the new search tool on Thursday"
      - "Move it to next week"
      - "Keep it on Friday, as first planned"
    answer: 0
    explanation: "Truong suggests showing only order tracking, which already works well. Vincent calls it a good trade-off: the customer gets an early demo, and Alan does not need to rush."
  - question: "When will Alan probably run the tests?"
    options:
      - "During the stand-up"
      - "On Thursday, after the demo"
      - "Between 2 and 4 p.m."
      - "Before 2 p.m."
      - "On Friday morning"
    answer: 3
    explanation: "The GPU server will be down from 2 to 4 p.m., and Alan says: \"I'll run the tests before that.\""
  - question: "Khoi says: \"I'm a bit swamped.\" What does Khoi mean?"
    options:
      - "Khoi feels sick"
      - "Khoi has a lot of work to do"
      - "Khoi does not understand the code"
      - "Khoi is bored with the project"
      - "Khoi is late for a meeting"
    answer: 1
    explanation: "\"Swamped\" means very busy, with too much work (ngập đầu trong công việc). Khoi still agrees to squeeze in the review before lunch."
  - question: "Choose the correct sentence."
    options:
      - "If I would have read the logs, I had found the bug."
      - "If I had read the logs, I would found the bug."
      - "If I have read the logs, I would have found the bug."
      - "If I read the logs, I would have find the bug."
      - "If I had read the logs, I would have found the bug."
    answer: 4
    explanation: "For a past that did not happen, use: if + had + past participle, would have + past participle. So: \"If I had read …, I would have found …\"."
---

<section id="conversation">
<h2>The conversation</h2>
<ul class="cast">
  <li class="s1"><strong>Vincent</strong>, team lead</li>
  <li class="s2"><strong>Alan</strong>, AI engineer</li>
  <li class="s3"><strong>Khoi</strong>, backend developer</li>
  <li class="s4"><strong>Truong</strong>, product manager</li>
</ul>
<p>The <mark>highlighted words</mark> are explained after the conversation.</p>
<p class="say s1"><span class="speaker">Vincent</span> Morning, everyone. Let's <mark>get the ball rolling</mark>. Alan, would you like to go first?</p>
<p class="say s2"><span class="speaker">Alan</span> Sure. Yesterday I was supposed to finish the new search tool for our support agent, but I <mark>ran into</mark> a strange bug. The agent kept calling the same tool again and again, and it never gave an answer.</p>
<p class="say s3"><span class="speaker">Khoi</span> Oh no. How long did it take you to notice?</p>
<p class="say s2"><span class="speaker">Alan</span> Too long! If I had checked the <mark>traces</mark> earlier, I would have found it in ten minutes. Instead, I spent the whole afternoon on it.</p>
<p class="say s1"><span class="speaker">Vincent</span> We've all been there. Did you <mark>figure out</mark> what caused it?</p>
<p class="say s2"><span class="speaker">Alan</span> Yes. When the tool found nothing, it returned an empty list. The model <mark>assumed</mark> that something had gone wrong, so it tried again. Now the tool returns a clear message, like "No orders found". I've also added a limit of eight steps.</p>
<p class="say s3"><span class="speaker">Khoi</span> <mark>Nice catch</mark>. I'll check my tools for the same problem.</p>
<p class="say s4"><span class="speaker">Truong</span> Sorry I'm late, everyone. I was on a call with the customer. They asked if we could <mark>bring</mark> Friday's demo <mark>forward</mark> to Thursday.</p>
<p class="say s3"><span class="speaker">Khoi</span> Thursday? That's tomorrow!</p>
<p class="say s2"><span class="speaker">Alan</span> I'd rather not <mark>rush</mark> it. The fix hasn't been reviewed yet, and we still need to run the tests.</p>
<p class="say s4"><span class="speaker">Truong</span> I see your point. What if we only showed them the order tracking part? It has been working well for weeks.</p>
<p class="say s1"><span class="speaker">Vincent</span> That sounds like a good <mark>trade-off</mark>. They get an early demo, and we don't break anything. Khoi, could you review Alan's <mark>pull request</mark> this morning?</p>
<p class="say s3"><span class="speaker">Khoi</span> I'm a bit <mark>swamped</mark>, but I can <mark>squeeze it in</mark> before lunch. Alan, would you mind adding a short description? Last time, I had no idea what I was looking at.</p>
<p class="say s2"><span class="speaker">Alan</span> Fair enough. I'll do it right after this meeting.</p>
<p class="say s1"><span class="speaker">Vincent</span> Great. Truong, please tell the customer that we'll only show order tracking tomorrow.</p>
<p class="say s4"><span class="speaker">Truong</span> Will do. I'll <mark>get back to</mark> them by ten. And I'm looking forward to seeing the new search tool when it's ready.</p>
<p class="say s1"><span class="speaker">Vincent</span> One more thing: the GPU server will be down for <mark>maintenance</mark> from 2 to 4 p.m. today, so save your work before then.</p>
<p class="say s2"><span class="speaker">Alan</span> Thanks for the <mark>heads-up</mark>. I'll run the tests before that.</p>
<p class="say s1"><span class="speaker">Vincent</span> OK, let's <mark>wrap up</mark>. Coffee, anyone?</p>
<p class="say s3"><span class="speaker">Khoi</span> I thought you'd never ask!</p>
</section>
<section id="words">
<h2>Difficult words</h2>
<ul class="words">
  <li><h3>get the ball rolling</h3><p class="ipa">idiom</p><p>to start an activity</p><p class="example">Let's get the ball rolling with a quick update.</p><p class="vi" lang="vi">bắt đầu (công việc, cuộc họp)</p></li>
  <li><h3>run into</h3><p class="ipa">phrasal verb · /ˌrʌn ˈɪntuː/</p><p>to meet a problem you did not expect</p><p class="example">We ran into a memory issue.</p><p class="vi" lang="vi">gặp phải (vấn đề)</p></li>
  <li><h3>trace</h3><p class="ipa">noun · /treɪs/</p><p>a record of every step a program or agent took</p><p class="example">The trace shows three tool calls.</p><p class="vi" lang="vi">bản ghi vết, nhật ký từng bước</p></li>
  <li><h3>figure out</h3><p class="ipa">phrasal verb · /ˌfɪɡjər ˈaʊt/</p><p>to find the answer by thinking</p><p class="example">I can't figure out this error.</p><p class="vi" lang="vi">tìm ra, hiểu ra</p></li>
  <li><h3>assume</h3><p class="ipa">verb · /əˈsuːm/</p><p>to believe something is true without checking</p><p class="example">Don't assume the input is valid.</p><p class="vi" lang="vi">cho rằng, mặc định rằng</p></li>
  <li><h3>nice catch</h3><p class="ipa">informal phrase</p><p>praise for someone who found a mistake</p><p class="example">Nice catch! I missed that typo.</p><p class="vi" lang="vi">phát hiện hay đấy, tinh mắt đấy</p></li>
  <li><h3>bring forward</h3><p class="ipa">phrasal verb · /ˌbrɪŋ ˈfɔːrwərd/</p><p>to move an event to an earlier time</p><p class="example">Can we bring the meeting forward to 9?</p><p class="vi" lang="vi">dời lên sớm hơn</p></li>
  <li><h3>rush</h3><p class="ipa">verb · /rʌʃ/</p><p>to do something too quickly</p><p class="example">If we rush the release, we'll miss bugs.</p><p class="vi" lang="vi">làm vội, làm gấp</p></li>
  <li><h3>trade-off</h3><p class="ipa">noun · /ˈtreɪd ɔːf/</p><p>a choice where you give up one thing to get another</p><p class="example">There is a trade-off between speed and quality.</p><p class="vi" lang="vi">sự đánh đổi</p></li>
  <li><h3>pull request</h3><p class="ipa">noun · /ˈpʊl rɪˌkwest/</p><p>a request to add your code changes to the main code</p><p class="example">Please review my pull request.</p><p class="vi" lang="vi">yêu cầu gộp mã (thường gọi là PR)</p></li>
  <li><h3>swamped</h3><p class="ipa">adjective · /swɑːmpt/</p><p>very busy, with too much work</p><p class="example">I'm swamped this week.</p><p class="vi" lang="vi">ngập đầu trong công việc</p></li>
  <li><h3>squeeze in</h3><p class="ipa">phrasal verb · /ˌskwiːz ˈɪn/</p><p>to find time for something in a busy day</p><p class="example">I can squeeze in a call at 3.</p><p class="vi" lang="vi">tranh thủ, cố sắp xếp thời gian</p></li>
  <li><h3>get back to</h3><p class="ipa">phrasal verb</p><p>to reply to someone later</p><p class="example">I'll get back to you this afternoon.</p><p class="vi" lang="vi">phản hồi lại (ai đó) sau</p></li>
  <li><h3>maintenance</h3><p class="ipa">noun · /ˈmeɪntənəns/</p><p>work that keeps a system in good condition</p><p class="example">The site is down for maintenance.</p><p class="vi" lang="vi">bảo trì</p></li>
  <li><h3>heads-up</h3><p class="ipa">noun · /ˈhedz ʌp/</p><p>an early warning or notice</p><p class="example">Just a heads-up: the API will change.</p><p class="vi" lang="vi">lời báo trước</p></li>
  <li><h3>wrap up</h3><p class="ipa">phrasal verb · /ˌræp ˈʌp/</p><p>to finish</p><p class="example">Let's wrap up in five minutes.</p><p class="vi" lang="vi">kết thúc, chốt lại</p></li>
</ul>
</section>
<section id="grammar">
<h2>Difficult grammar</h2>
<div class="grammar-card">
<h3>Third conditional: a past that did not happen</h3>
<p class="example">If I <strong>had checked</strong> the traces earlier, I <strong>would have found</strong> it in ten minutes.</p>
<p><strong>Form:</strong> if + had + past participle, would have + past participle. Alan did not check early, and did not find the bug quickly. Use it to talk about regrets and lessons learned.</p>
<p class="vi" lang="vi">Câu điều kiện loại 3, nói về điều trái với thực tế trong quá khứ ("Nếu lúc đó tôi đã… thì tôi đã…").</p>
</div>
<div class="grammar-card">
<h3>Was supposed to: a plan that was not completed</h3>
<p class="example">Yesterday I <strong>was supposed to finish</strong> the new search tool.</p>
<p><strong>Form:</strong> was/were supposed to + verb. It often means the plan did not happen. It is a polite way to say that you are late, and then you give the reason with "but".</p>
<p class="vi" lang="vi">"Đáng lẽ phải…", thường ngụ ý là việc đó chưa làm được.</p>
</div>
<div class="grammar-card">
<h3>Present perfect passive: is the work done?</h3>
<p class="example">The fix <strong>hasn't been reviewed</strong> yet.</p>
<p><strong>Form:</strong> has/have (not) been + past participle. The work matters here, not the person who does it. Use "yet" in negative sentences and questions, and "already" in positive ones: "The fix has already been tested."</p>
<p class="vi" lang="vi">Thể bị động ở thì hiện tại hoàn thành, "vẫn chưa được…" hoặc "đã được…".</p>
</div>
<div class="grammar-card">
<h3>Reported questions: say what someone asked</h3>
<p class="example">They asked <strong>if we could bring</strong> Friday's demo forward.</p>
<p>The customer's real words were: "<em>Can you</em> bring the demo forward?" In a reported yes/no question, use "if" or "whether", put the subject before the verb, and usually move the verb one step into the past (can → could).</p>
<p class="vi" lang="vi">Câu hỏi gián tiếp. Không đảo ngữ: nói "asked if we could", không nói "asked could we".</p>
</div>
<div class="grammar-card">
<h3>What if + past simple: a soft suggestion</h3>
<p class="example"><strong>What if</strong> we only <strong>showed</strong> them the order tracking part?</p>
<p>"Showed" is a past form, but Truong is talking about tomorrow. The past form makes the idea softer and more polite. "What if we show…?" is also correct, and more direct.</p>
<p class="vi" lang="vi">"Hay là mình… thì sao?". Động từ ở dạng quá khứ nhưng nghĩa là tương lai.</p>
</div>
<div class="grammar-card">
<h3>Verb + -ing or base verb?</h3>
<p class="example">Would you mind <strong>adding</strong> a description? · I'm looking forward to <strong>seeing</strong> it. · I'd rather not <strong>rush</strong> it.</p>
<ul>
  <li><strong>would you mind + -ing:</strong> a polite request. To agree, answer "Not at all" or "No problem".</li>
  <li><strong>look forward to + -ing:</strong> here "to" is a preposition, so never write "look forward to see".</li>
  <li><strong>would rather (not) + base verb:</strong> a polite way to say what you prefer, with no "to".</li>
</ul>
<p class="vi" lang="vi">"Bạn có phiền…", "Tôi rất mong được…", "Tôi thà (không)… thì hơn".</p>
</div>
</section>
<section id="takeaways">
<h2>Key takeaways</h2>
<ul>
  <li>In a stand-up, say what you did, what went wrong and what you will do next: "I was supposed to…, but I ran into…".</li>
  <li>Learn phrasal verbs as one unit: run into, figure out, bring forward, squeeze in, wrap up.</li>
  <li>Disagree politely: "I'd rather not…", "I see your point", "What if we…?".</li>
  <li>For a past you want to change, use: if + had done, would have done.</li>
</ul>
</section>
