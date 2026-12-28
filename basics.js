// Money basics: short lessons with sources, and which quizzes you have passed.
(() => {
  const $ = id => document.getElementById(id), KEY = "venturelab-basics";
  const read = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(d?.passed) ? d.passed : []; } catch { return []; } };
  let passed = read();
  const LESSONS = [
    { title: "Start early", body: "When your money earns a return, the next year you earn on the return too. At a steady 7% a year, $100 a month for 40 years grows to about $262,000, and you put in $48,000. Starting 10 years later gives about $122,000 from $36,000. Real returns are not steady, and some years lose money.",
      source: ["Try your own numbers", "tools.html"], quiz: [["Why does starting early matter so much?", ["Returns have more years to build on each other", "Prices are always lower for young people"], 0], ["Is a 7% return guaranteed every year?", ["Yes", "No"], 1]] },
    { title: "An emergency fund", body: "An emergency fund is cash set aside for surprises: a car repair, a medical bill, lost income. How much you need depends on your life, and even a small amount helps. Keep it somewhere safe and easy to reach, such as a bank or credit union account, not in investments that can fall right when you need them.",
      source: ["Consumer Financial Protection Bureau guide", "https://www.consumerfinance.gov/an-essential-guide-to-building-an-emergency-fund/"], quiz: [["Where does an emergency fund belong?", ["In a safe account you can reach", "In a risky stock"], 0], ["A small emergency fund is:", ["Pointless", "Still helpful"], 1]] },
    { title: "Your credit score", body: "Lenders use a credit score to guess how likely you are to pay them back. For FICO scores, payment history counts 35%, the amount you owe 30%, how long you have had credit 15%, new credit 10% and the mix of credit types 10%. Paying every bill on time matters most.",
      source: ["myFICO: what is in your score", "https://www.myfico.com/crediteducation/whatsinyourscore.aspx"], quiz: [["What counts most in a FICO score?", ["Payment history", "Your salary"], 0], ["Owing a lot compared with your limits tends to:", ["Raise your score", "Lower your score"], 1]] },
    { title: "The Roth IRA", body: "A Roth IRA is a retirement account. You put in money you have already paid tax on, and qualified withdrawals later are tax free. You need earned income, such as pay from a job. For 2027 the most you can put into IRAs is $7,500 if you are under 50, or your pay for the year if that is less. High earners can put in less or nothing: for a single person the limit starts shrinking at $158,000 of income. An IRA is an account, so you still choose what to invest in inside it.",
      source: ["IRS: limits for 2027", "https://irs.gov/newsroom/401k-limit-increases-to-25500-for-2027-ira-limit-remains-7500"], quiz: [["Money goes into a Roth IRA:", ["Before tax", "After tax"], 1], ["You earned $3,000 this year. The most you can put in is:", ["$3,000", "$7,500"], 0]] }
  ];
  const count = () => $("basicsCount").textContent = `${passed.length} of ${LESSONS.length} quizzes passed`;
  $("basics").innerHTML = LESSONS.map((l, i) => `<section class="panel"><h2>${l.title}</h2><p>${l.body}</p>
    <p class="soft">${l.source[1].startsWith("http") ? "Source: " : ""}<a href="${l.source[1]}"${l.source[1].startsWith("http") ? ' target="_blank" rel="noopener"' : ""}>${l.source[0]}</a></p>
    <details><summary>Take the quiz</summary><form data-quiz="${i}">${l.quiz.map(([q, choices], n) => `<fieldset><legend>${q}</legend>${choices.map((c, k) => `<label class="choice"><input type="radio" name="b${i}q${n}" value="${k}" required><span>${c}</span></label>`).join("")}</fieldset>`).join("")}<button class="primary" type="submit">Check answers</button><p class="note" role="status" hidden></p></form></details></section>`).join("");
  $("basics").addEventListener("submit", e => {
    e.preventDefault();
    const i = Number(e.target.dataset.quiz), quiz = LESSONS[i].quiz, answers = new FormData(e.target);
    const right = quiz.filter((q, n) => Number(answers.get(`b${i}q${n}`)) === q[2]).length, out = e.target.querySelector(".note");
    out.hidden = false;
    out.textContent = right === quiz.length ? "All correct." : `${right} of ${quiz.length} right. Check the lesson and try again.`;
    if (right === quiz.length && !passed.includes(i)) { passed.push(i); try { localStorage.setItem(KEY, JSON.stringify({ passed })); } catch {} count(); }
  });
  count();
})();
