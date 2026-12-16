---
title: "The Expensive Weekend: a Surprise AI Bill"
description: "An urgent Monday meeting in an AI office: an agent ran all weekend and spent too much money. With vocabulary in English and Vietnamese, grammar notes and a short exam."
date: 2026-12-16
topic: "English Reading"
num: 2
kind: "reading"
tags:
  - "English Reading"
readingTime: 10
intro: "It is Monday, 8:30 a.m. Something went wrong over the weekend, and the team meets to talk about an <strong>incident</strong>, a serious problem in a running system. Read the conversation once without stopping, then study the words and grammar, and read it again. Five words from the first reading come back here: <em>figure out</em>, <em>squeeze in</em>, <em>trace</em>, <em>maintenance</em> and <em>rush</em>. Can you still remember them?"
objectives:
  - "Follow a natural conversation about a problem, its cause and its fix."
  - "Understand and use 16 common words and phrases for incidents at work."
  - "Recognize six difficult grammar patterns and use them at work."
quiz:
  - question: "Why did the report agent keep running all weekend?"
    options:
      - "Many customers were asking for reports"
      - "Truong had asked for extra reports"
      - "The model was slower than usual"
      - "Every query failed, and the step limit was missing"
      - "Alan had forgotten to turn off the dashboard"
    answer: 3
    explanation: "The sales database was down for maintenance, so every query failed and the agent tried again. The limit of ten steps would have stopped it, but that line had been left out of the new settings file."
  - question: "How will Truong get the numbers for the 11 o'clock meeting?"
    options:
      - "The report agent will run again at ten"
      - "Khoi will run the query by hand and send a spreadsheet"
      - "Alan will copy them from the dashboard"
      - "Truong will use the numbers from last week"
      - "Vincent will ask the finance team for them"
    answer: 1
    explanation: "Khoi offers a workaround: \"I'll run the query by hand and send you a spreadsheet by ten.\" The agent itself stays off until the old version is back."
  - question: "Why does Alan want a separate cap for each agent?"
    options:
      - "To make the reports shorter"
      - "To give the finance team more details"
      - "To let the report agent spend more money"
      - "To avoid writing a test for the step limit"
      - "To keep the support agent working if another agent spends too much"
    answer: 4
    explanation: "Truong worries that customers could be cut off on a busy day. With separate caps, a problem in the report agent cannot use up the support agent's budget."
  - question: "Vincent says: \"Let's not point fingers.\" What does Vincent mean?"
    options:
      - "We should not blame each other"
      - "We should not touch the settings"
      - "We should not talk to the customer"
      - "We should not make the same mistake again"
      - "We should not waste time on a fix"
    answer: 0
    explanation: "\"Point fingers\" means to blame people (đổ lỗi). Vincent wants the team to find the root cause instead, and also admits to missing the problem in the review."
  - question: "Choose the correct sentence."
    options:
      - "Not once the agent did send an alert."
      - "Not once the agent sent an alert."
      - "Not once did the agent send an alert."
      - "Not once did the agent sent an alert."
      - "Not once has the agent send an alert."
    answer: 2
    explanation: "When a sentence starts with a negative phrase like \"not once\", use question word order: did + subject + base verb. So: \"Not once did the agent send …\"."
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
<p class="say s1"><span class="speaker">Vincent</span> Thanks for jumping on so early, everyone. I'll get straight to the point: our model bill has gone crazy. Alan, what do we know so far?</p>
<p class="say s2"><span class="speaker">Alan</span> On a normal weekend we spend about forty dollars. By the time I opened my laptop this morning, we had already <mark>burned through</mark> six hundred. There's a huge <mark>spike</mark> on the dashboard, starting at 1 a.m. on Saturday.</p>
<p class="say s4"><span class="speaker">Truong</span> Six hundred? Please tell me that was real customers.</p>
<p class="say s2"><span class="speaker">Alan</span> I wish! I've <mark>ruled out</mark> customer traffic, because the support agent was as quiet as ever. The <mark>culprit</mark> is the report agent, the one that runs every night.</p>
<p class="say s3"><span class="speaker">Khoi</span> Uh-oh, that one's mine. But it only takes six or seven steps. What on earth was it doing all weekend?</p>
<p class="say s2"><span class="speaker">Alan</span> I went through the traces. The sales database was down for maintenance, so every query failed, and the agent just kept trying. The longer the history got, the more each call cost. And not once did it send us an alert.</p>
<p class="say s3"><span class="speaker">Khoi</span> Hang on, there's a limit of ten steps. It should have stopped by itself.</p>
<p class="say s2"><span class="speaker">Alan</span> That's the weird part. The limit is gone. Someone must have removed it last week.</p>
<p class="say s3"><span class="speaker">Khoi</span> Oh no. I moved all the settings to a new file on Friday. I was rushing to finish before the weekend, so I must have left that line out. Sorry, everyone.</p>
<p class="say s1"><span class="speaker">Vincent</span> Well, I approved that change, so I missed it too. Let's not <mark>point fingers</mark>. I'd rather talk about the <mark>root cause</mark>. How did this <mark>slip through the cracks</mark>?</p>
<p class="say s2"><span class="speaker">Alan</span> We don't have a test for the step limit, which is why nobody noticed. I'll add one today.</p>
<p class="say s3"><span class="speaker">Khoi</span> And I'll <mark>roll back</mark> to Thursday's version right after this call. The agent is switched off for now, so it can't do any more damage.</p>
<p class="say s4"><span class="speaker">Truong</span> Switched off? I need last week's sales numbers for a customer meeting at eleven!</p>
<p class="say s3"><span class="speaker">Khoi</span> Don't panic. The database is back up, so there's an easy <mark>workaround</mark>: I'll run the query by hand and send you a spreadsheet by ten.</p>
<p class="say s4"><span class="speaker">Truong</span> You're a lifesaver.</p>
<p class="say s1"><span class="speaker">Vincent</span> OK, and how do we make sure this never happens again?</p>
<p class="say s2"><span class="speaker">Alan</span> We should <mark>cap</mark> the daily spending. Once an agent hits, say, fifty dollars, it stops, no matter what. <mark>In hindsight</mark>, we should have done that on day one.</p>
<p class="say s4"><span class="speaker">Truong</span> But what if we have a really busy day? I don't want customers to be cut off.</p>
<p class="say s2"><span class="speaker">Alan</span> Good point. Then let's give each agent its own cap. That way, the support agent keeps working even if another one goes wild.</p>
<p class="say s1"><span class="speaker">Vincent</span> I like it. I'd also like to have an alert set up by tomorrow. Alan, can you <mark>look into</mark> that?</p>
<p class="say s2"><span class="speaker">Alan</span> Sure. Until it's ready, I'll <mark>keep an eye on</mark> the dashboard myself.</p>
<p class="say s1"><span class="speaker">Vincent</span> Perfect. Now I just have to <mark>bite the bullet</mark> and explain the bill to the finance team.</p>
<p class="say s3"><span class="speaker">Khoi</span> Good luck with that. At least we figured it out in half an hour.</p>
<p class="say s1"><span class="speaker">Vincent</span> Nice try, Khoi, but you're not <mark>off the hook</mark> yet. Could you write the <mark>postmortem</mark>? One page is enough.</p>
<p class="say s3"><span class="speaker">Khoi</span> Fair enough. I'll squeeze it in after lunch. And the coffee's on me this week.</p>
<p class="say s4"><span class="speaker">Truong</span> Six hundred dollars' worth of coffee? I'm in!</p>
</section>
<section id="words">
<h2>Difficult words</h2>
<ul class="words">
  <li><h3>burn through</h3><p class="ipa">phrasal verb · /ˌbɜːrn ˈθruː/</p><p>to use a lot of something, such as money, very quickly</p><p class="example">The agent burned through our tokens in an hour.</p><p class="vi" lang="vi">tiêu sạch, ngốn hết (tiền, tài nguyên) rất nhanh</p></li>
  <li><h3>spike</h3><p class="ipa">noun · /spaɪk/</p><p>a sudden, large increase</p><p class="example">We saw a spike in errors after the release.</p><p class="vi" lang="vi">sự tăng vọt</p></li>
  <li><h3>rule out</h3><p class="ipa">phrasal verb · /ˌruːl ˈaʊt/</p><p>to decide that something is not the cause or not possible</p><p class="example">We ruled out a network problem.</p><p class="vi" lang="vi">loại trừ (khả năng)</p></li>
  <li><h3>culprit</h3><p class="ipa">noun · /ˈkʌlprɪt/</p><p>the person or thing that caused a problem</p><p class="example">The culprit was one missing comma.</p><p class="vi" lang="vi">thủ phạm</p></li>
  <li><h3>point fingers</h3><p class="ipa">idiom</p><p>to blame other people</p><p class="example">Let's fix the bug and not point fingers.</p><p class="vi" lang="vi">đổ lỗi cho người khác</p></li>
  <li><h3>root cause</h3><p class="ipa">noun · /ˌruːt ˈkɔːz/</p><p>the first, real reason for a problem</p><p class="example">The root cause was an old setting.</p><p class="vi" lang="vi">nguyên nhân gốc rễ</p></li>
  <li><h3>slip through the cracks</h3><p class="ipa">idiom</p><p>to be missed by everyone, by accident</p><p class="example">Small bugs often slip through the cracks.</p><p class="vi" lang="vi">bị bỏ sót, lọt lưới</p></li>
  <li><h3>roll back</h3><p class="ipa">phrasal verb · /ˌroʊl ˈbæk/</p><p>to return to an earlier version that worked</p><p class="example">If the release fails, we'll roll back.</p><p class="vi" lang="vi">quay lại phiên bản trước</p></li>
  <li><h3>workaround</h3><p class="ipa">noun · /ˈwɜːrkəraʊnd/</p><p>a temporary way to avoid a problem without fixing it</p><p class="example">Restarting the server is only a workaround.</p><p class="vi" lang="vi">cách xử lý tạm thời</p></li>
  <li><h3>cap</h3><p class="ipa">verb, noun · /kæp/</p><p>to set a highest limit; the limit itself</p><p class="example">We capped the answer at 200 tokens.</p><p class="vi" lang="vi">đặt mức trần; mức trần</p></li>
  <li><h3>in hindsight</h3><p class="ipa">phrase · /ɪn ˈhaɪndsaɪt/</p><p>looking back now, with what we know today</p><p class="example">In hindsight, the plan was too big.</p><p class="vi" lang="vi">giờ nhìn lại thì</p></li>
  <li><h3>look into</h3><p class="ipa">phrasal verb · /ˌlʊk ˈɪntuː/</p><p>to study a problem or question to learn more</p><p class="example">I'll look into the slow response times.</p><p class="vi" lang="vi">tìm hiểu, xem xét (một vấn đề)</p></li>
  <li><h3>keep an eye on</h3><p class="ipa">idiom</p><p>to watch something carefully for some time</p><p class="example">Please keep an eye on the memory usage.</p><p class="vi" lang="vi">để mắt tới, theo dõi</p></li>
  <li><h3>bite the bullet</h3><p class="ipa">idiom</p><p>to do something unpleasant that you cannot avoid</p><p class="example">Let's bite the bullet and rewrite this module.</p><p class="vi" lang="vi">cắn răng mà làm (việc khó chịu)</p></li>
  <li><h3>off the hook</h3><p class="ipa">idiom</p><p>free from blame or from a duty</p><p class="example">The tests passed, so I'm off the hook.</p><p class="vi" lang="vi">thoát tội, thoát trách nhiệm</p></li>
  <li><h3>postmortem</h3><p class="ipa">noun · /ˌpoʊstˈmɔːrtəm/</p><p>a report about what went wrong and what to change</p><p class="example">The postmortem lists three lessons.</p><p class="vi" lang="vi">báo cáo phân tích sau sự cố</p></li>
</ul>
</section>
<section id="grammar">
<h2>Difficult grammar</h2>
<div class="grammar-card">
<h3>By the time + past perfect: too late</h3>
<p class="example"><strong>By the time</strong> I <strong>opened</strong> my laptop, we <strong>had already burned through</strong> six hundred.</p>
<p><strong>Form:</strong> by the time + past simple, had (already) + past participle. Two things happened in the past. The one with "had" happened first: the money was spent, and then Alan opened the laptop.</p>
<p class="vi" lang="vi">"Đến lúc… thì đã… rồi". Việc xảy ra trước dùng quá khứ hoàn thành.</p>
</div>
<div class="grammar-card">
<h3>Must have and should have: talk about the past</h3>
<p class="example">Someone <strong>must have removed</strong> it. · It <strong>should have stopped</strong> by itself.</p>
<ul>
  <li><strong>must have + past participle:</strong> you did not see it, but you are almost sure it happened.</li>
  <li><strong>should have + past participle:</strong> it was expected or it was the right thing to do, but it did not happen.</li>
</ul>
<p class="vi" lang="vi">"Must have" = chắc hẳn là đã… (suy đoán). "Should have" = đáng lẽ phải… (nhưng đã không).</p>
</div>
<div class="grammar-card">
<h3>The longer…, the more…: two things change together</h3>
<p class="example"><strong>The longer</strong> the history got, <strong>the more</strong> each call cost.</p>
<p><strong>Form:</strong> the + comparative + subject + verb, the + comparative + subject + verb. Use "the" in both parts. Another example: "The shorter the prompt is, the faster the answer comes."</p>
<p class="vi" lang="vi">So sánh kép: "Càng… thì càng…".</p>
</div>
<div class="grammar-card">
<h3>Not once did it…: negative words first</h3>
<p class="example"><strong>Not once did it send</strong> us an alert.</p>
<p>The normal sentence is: "It did not send us an alert once." To make it stronger, put the negative phrase first, then use question word order: did + subject + base verb. "Never" and "rarely" work the same way: "Never have I seen such a bill."</p>
<p class="vi" lang="vi">Đảo ngữ để nhấn mạnh: "Không một lần nào nó…". Sau "did", động từ ở dạng nguyên mẫu.</p>
</div>
<div class="grammar-card">
<h3>Which is why: one word for a whole idea</h3>
<p class="example">We don't have a test for the step limit, <strong>which is why</strong> nobody noticed.</p>
<p>Here "which" does not mean "the limit". It means the whole first part: "we don't have a test". Always put a comma before this "which". You can also say ", which means…" or ", which was a surprise".</p>
<p class="vi" lang="vi">"…, đó là lý do vì sao…". "Which" thay cho cả mệnh đề phía trước.</p>
</div>
<div class="grammar-card">
<h3>Have something done: someone does it for you</h3>
<p class="example">I'd like to <strong>have an alert set up</strong> by tomorrow.</p>
<p><strong>Form:</strong> have + object + past participle. Vincent will not set up the alert; someone else will. In speaking, "get" is also common: "I'll get the code reviewed today."</p>
<p class="vi" lang="vi">Thể sai khiến: nhờ hoặc yêu cầu người khác làm việc gì đó cho mình.</p>
</div>
</section>
<section id="takeaways">
<h2>Key takeaways</h2>
<ul>
  <li>Talk about a problem in order: what happened, the root cause, the workaround, and how to stop it from happening again.</li>
  <li>Learn phrasal verbs as one unit: burn through, rule out, roll back, look into.</li>
  <li>Talk about mistakes without blame: "I missed it too", "Let's not point fingers", "In hindsight, we should have…".</li>
  <li>Use "must have" + past participle for a strong guess about the past, and "should have" + past participle for something that did not happen.</li>
</ul>
</section>
