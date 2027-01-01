// Companies, research notes and lesson quizzes. All of it is made up for the game.
const SECTORS = ["AI & Software", "Healthcare", "Climate", "Fintech", "Consumer", "Education"];

// research: [founders, customers, money, competition]. Each note is [text, signal] where signal is 1, 0 or -1.
const SEED = [
  { id: "north", name: "Northstar AI", sector: "AI & Software", stage: "Seed", desc: "Workflow automation for small businesses.", ask: 500000, valuation: 4000000, traction: "120 pilot users", team: "2 founders",
    research: [["One founder ran operations at a plumbing company for six years. The other built the product.", 1], ["Only 31 of the 120 pilot users logged in last week.", -1], ["Eleven months of cash left at current spending.", 0], ["Three larger tools offer similar automation.", -1]] },
  { id: "green", name: "Verdant Grid", sector: "Climate", stage: "Seed", desc: "Tools that help commercial buildings reduce energy waste.", ask: 750000, valuation: 6000000, traction: "3 paid pilots", team: "3 founders",
    research: [["The founders include a building engineer who has managed large sites.", 1], ["All three pilot customers asked to add more buildings.", 1], ["Sales take about nine months to close.", -1], ["Big vendors sell this, but mostly to much larger buildings.", 0]] },
  { id: "well", name: "Wellnest", sector: "Healthcare", stage: "Pre-seed", desc: "Care coordination tools for families.", ask: 350000, valuation: 2800000, traction: "500 waitlist signups", team: "2 founders",
    research: [["Neither founder has worked in healthcare before.", -1], ["The waitlist came from one viral post. Few have replied since.", -1], ["They have not decided who pays: families or clinics.", -1], ["Few products focus on families caring for a parent.", 1]] },
  { id: "ledger", name: "Ledgerly", sector: "Fintech", stage: "Seed", desc: "Cash-flow tools for independent businesses.", ask: 600000, valuation: 5000000, traction: "40 active businesses", team: "3 founders",
    research: [["A founder spent eight years doing small-business lending.", 1], ["36 of 40 businesses still pay after six months.", 1], ["Each customer pays back its sales cost in about five months.", 1], ["Banks could add a similar feature to their own apps.", -1]] },
  { id: "learn", name: "LearnLoop", sector: "Education", stage: "Pre-seed", desc: "Practice tools that help students learn through feedback.", ask: 300000, valuation: 2400000, traction: "8 school pilots", team: "2 founders",
    research: [["Both founders are former teachers.", 1], ["Teachers in six of eight schools use it weekly.", 1], ["School budgets are set once a year, so sales are slow.", -1], ["Free alternatives cover part of what it does.", 0]] },
  { id: "morrow", name: "Morrow Goods", sector: "Consumer", stage: "Seed", desc: "A refill-first household goods brand.", ask: 450000, valuation: 3600000, traction: "900 early customers", team: "3 founders",
    research: [["The team has launched one consumer product before.", 0], ["About half of customers ordered a second time.", 1], ["Shipping refills eats most of the profit on small orders.", -1], ["Large brands have started selling refills too.", -1]] }
];

const NOTE_POOL = [
  [["A founder worked in this industry for years.", 1], ["First-time founders who are learning quickly.", 0], ["One cofounder left last month.", -1]],
  [["Early users come back every week without reminders.", 1], ["Users like it, but none have paid yet.", 0], ["Most people who try it stop within a month.", -1]],
  [["Spending is low and there is a clear plan for the money.", 1], ["About a year of cash after this round.", 0], ["Spending has doubled with little to show for it.", -1]],
  [["Few competitors, and switching to them is hard.", 1], ["A handful of similar startups.", 0], ["A large company just launched the same thing.", -1]]
];
const RESEARCH_TOPICS = ["Founders", "Customers", "Money", "Competition"];

// Each quiz item: [question, [choices], index of the right choice]
const QUIZZES = [
  [["What does a VC firm usually get for its money?", ["An ownership stake", "A fixed monthly repayment", "Free products"], 0], ["Why do funds back several companies?", ["Outcomes are uncertain", "It guarantees a profit", "Rules require exactly ten"], 0]],
  [["A $6M pre-money company raises $2M. What is the post-money value?", ["$4M", "$8M", "$12M"], 1], ["What share does that new investor get, using the simple formula?", ["33%", "20%", "25%"], 2]],
  [["Which is the strongest sign of demand?", ["A big waitlist", "Customers who pay again", "A founder's forecast"], 1], ["What is due diligence for?", ["Finding a company with no risks", "Checking claims and understanding risks", "Setting the founder's salary"], 1]],
  [["What are reserves?", ["Money held back for later rounds", "Profit already paid out", "A company's debts"], 0], ["What does putting half the fund in one company do?", ["Removes risk", "Increases concentration risk", "Raises every company's value"], 1]],
  [["What usually causes dilution?", ["A company issuing new shares", "An investor selling shares", "A change of company name"], 0], ["Can your percentage fall while your stake gains value?", ["No, never", "Yes, if company value rises enough", "Only after an IPO"], 1]],
  [["$200K returns $600K. What is the MOIC?", ["2.0x", "3.0x", "4.0x"], 1], ["An estimated gain on a company you still hold is:", ["Cash in the bank", "A paper gain", "A dividend"], 1]]
];
