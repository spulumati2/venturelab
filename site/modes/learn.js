// Extra lessons and official reading for each market.
(() => {
  const add = (id, readName, readUrl, lessons) => { if (!MODES[id]) return; MODES[id].lessons.push(...lessons); MODES[id].read = [readName, readUrl]; };
  const L = (title, summary, body, ...quiz) => ({ title, summary, body, quiz });
  const gov = "https://www.investor.gov/introduction-investing";

  add("stocks", "Introduction to Investing, from the US Securities and Exchange Commission", gov, [
    L("Price and value", "A $20 share is not cheaper than a $200 share.", "A share price on its own says little. A company worth $1 billion can be split into 10 million shares at $100 or 100 million shares at $10. To compare companies, people look at the value of all the shares together and at what the company earns.",
      ["Company A trades at $10, company B at $100. Which is bigger?", ["B", "You cannot tell from the price"], 1], ["The value of all a company's shares is:", ["Price times number of shares", "The price of one share"], 0]),
    L("Growth on growth", "Why time matters.", "If $1,000 grows 7% in a year you have $1,070. The next year you earn 7% on $1,070. After 10 years at that steady rate it is about $1,967. Real returns are never steady and can be negative.",
      ["$1,000 grows 10% twice. You have:", ["$1,200", "$1,210"], 1], ["Are real yearly returns guaranteed?", ["Yes", "No"], 1])
  ]);
  // Added last: saved quiz results are stored by position, so new lessons go at the end.
  MODES.stocks?.lessons.push(
  { title: "Buffett's rules", summary: "Six habits from a famous investor.", body: "Avoid big careless losses. Buy only what you understand. Think in years, not weeks. A price tells you what you pay, not what you get. Be careful when everyone is excited. A low-cost index fund is a sensible choice for most people. Open the rules on the Market page to see where each one comes from.",
    quiz: [["Everyone is rushing to buy one stock. A careful investor would:", ["Buy as much as possible", "Slow down and check what it is worth", "Borrow to buy more"], 1], ["Which follows the idea of buying what you understand?", ["Buying because a friend said so", "Knowing how the company makes money first", "Picking the funniest name"], 1]] });
  add("bonds", "Bond questions and answers, from Investor.gov", gov + "/investing-basics/investment-products/bonds-or-fixed-income-products/bonds", [
    L("Yield", "What you earn for the price you pay.", "A bond paying $50 a year yields 5% at a price of $1,000. If you buy it for $900, that $50 is about 5.6% of what you paid, and you may also get $1,000 back at the end.",
      ["A bond pays $40 a year and costs $800. Interest as a share of price:", ["4%", "5%"], 1], ["When a bond's price falls, its yield:", ["Rises", "Falls"], 0]),
    L("Inflation", "Fixed payments buy less over time.", "A bond pays a fixed number of dollars. If prices in shops rise 3% a year, those dollars buy less each year. A bond that pays 4% then gains you only about 1% in buying power.",
      ["Interest 3%, inflation 5%. Your buying power:", ["Shrinks", "Grows"], 0], ["High inflation is usually bad for:", ["Lenders at a fixed rate", "Borrowers at a fixed rate"], 0])
  ]);
  // Added last, so earlier quiz results stay with their lessons.
  MODES.bonds?.lessons.push(
    L("Coupons and face value", "How to work out what a bond pays.", "Face value is what the borrower repays at the end, $1,000 here. The coupon rate is the yearly interest as a share of face value. A 6% coupon pays $60 a year, usually as two payments of $30. The coupon stays the same, but the price of the bond moves. Pay less than $1,000 and you buy at a discount, so your yield is higher than the coupon. Pay more and you buy at a premium, so your yield is lower. The date the money is repaid is called maturity.",
      ["A bond has a $1,000 face value and a 5% coupon. It pays each year:", ["$5", "$50", "$500"], 1], ["You pay $950 for that bond. Its yield is:", ["Higher than 5%", "Lower than 5%", "Exactly 5%"], 0], ["When interest rates rise, the coupon on a bond you own:", ["Goes up", "Stays the same"], 1]));
  add("crypto", "Crypto asset investments, from Investor.gov", gov + "/investing-basics/investment-products/crypto-asset-related-investments", [
    L("Who holds your coins", "Exchanges and wallets.", "If a company holds your coins for you and it fails, you may not get them back. Bank deposit insurance generally does not cover crypto. If you hold them yourself and lose your recovery phrase, nobody can restore it.",
      ["Your exchange fails. Your coins are:", ["Always safe", "Possibly lost"], 1], ["Lose your own recovery phrase and:", ["Support resets it", "The coins may be gone for good"], 1]),
    L("Fees add up", "Small costs, many trades.", "This game charges 0.5% to buy and 0.5% to sell. Trade the same money in and out 20 times and fees take roughly a fifth of it, before prices move at all.",
      ["Who gains most from lots of trading?", ["Whoever collects the fees", "Always the trader"], 0], ["Buying and selling once here costs about:", ["0.5%", "1%"], 1])
  ]);
  add("fx", "Foreign currency fraud advisory, from the US Commodity Futures Trading Commission", "https://www.cftc.gov/LearnAndProtect/AdvisoriesAndArticles/FraudAdv_Forex.html", [
    L("Two currencies at once", "Every price compares two monies.", "Buying krone with dollars means you think the krone will do better than the dollar. You can be right about Norvia and still lose if the dollar gets stronger.",
      ["Buying a currency is a view on:", ["One country only", "One money against another"], 1], ["The dollar strengthens. Your krone are worth:", ["Fewer dollars", "More dollars"], 0]),
    L("Forex scams", "Be careful with promises.", "Fraudsters advertise currency trading with promises of quick, safe profits, often through social media. No trading is both high return and risk free.",
      ["\"Guaranteed profit trading currencies\" is:", ["A red flag", "Normal"], 0], ["Before sending money you should:", ["Check the firm is registered", "Act fast"], 0])
  ]);
  add("property", "Ready to buy a home, from the US Consumer Financial Protection Bureau", "https://www.consumerfinance.gov/consumer-tools/mortgages/ready-to-buy-a-home/", [
    L("Cash flow and price gains", "Two ways to earn.", "Cash flow is what is left each month after upkeep and loan payments. A price gain only becomes money when you sell. A property can rise in value while costing you money every month.",
      ["Rent 1,000, upkeep 300, loan 800. Monthly cash flow:", ["+200", "-100"], 1], ["When does a price gain become cash?", ["When you sell", "Every month"], 0]),
    L("Too much in one thing", "One building is one bet.", "A home is large and hard to sell in pieces. If most of your money is in one property, one bad tenant or one closed factory nearby affects nearly all of it.",
      ["Owning one property with all your money is:", ["Concentrated", "Diversified"], 0], ["Can you sell half a house quickly to pay a bill?", ["Usually not", "Yes, any day"], 0])
  ]);
  add("derivatives", "Basics of Futures Trading, from the US Commodity Futures Trading Commission", "https://www.cftc.gov/LearnAndProtect/EducationCenter/FuturesMarketBasics/index.htm", [
    L("Hedging", "Using these tools to lower risk.", "A wheat farmer can sell futures to lock in a price before harvest. If wheat falls, the futures gain makes up for the lower sale price. A shareholder can buy a put as a kind of insurance.",
      ["A farmer worried about falling prices would:", ["Sell wheat futures", "Buy wheat futures"], 0], ["A put on shares you own acts like:", ["Insurance against a fall", "Extra dividends"], 0]),
    L("Position size", "How much to risk.", "Decide how much you can lose before you open a trade. An option can go to zero and a future can lose more than the deposit, so many people risk only a small part of their money on one idea.",
      ["Before opening a trade you should know:", ["How much you could lose", "Only how much you could gain"], 0], ["Putting everything into one option means:", ["You could lose it all", "You cannot lose"], 0])
  ]);
  MODES.stocks?.lessons.push(
    L("Reading a company", "What the report card numbers mean.", "Sales is money coming in. Profit is what is left after costs. The P/E ratio is the share price divided by the profit per share: it shows how many dollars people pay for one dollar of yearly profit. A high P/E often means buyers expect fast growth, and the price can fall hard if growth disappoints. Debt has to be repaid even in a bad year. Switch to Advanced to see these numbers for each company.",
      ["A share costs $40 and the company earns $2 per share. The P/E is:", ["20", "80"], 0], ["A company with no profit:", ["Has no useful P/E ratio", "Has a P/E of 100"], 0]));
})();
