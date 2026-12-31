const educators = [
  { _id: "mariam-hassan", name: "Mariam Hassan", subject: "Physics" },
  { _id: "omar-khaled", name: "Omar Khaled", subject: "Mathematics" },
  { _id: "yasmin-ali", name: "Yasmin Ali", subject: "Chemistry" },
  { _id: "nour-adel", name: "Nour Adel", subject: "Biology" },
];

const courses = {
  "mariam-hassan": [
    ["Motion and Forces", "Read motion graphs and apply Newton’s laws to everyday examples."],
    ["Work, Energy and Power", "Calculate work and follow how energy changes form."],
    ["Electric Circuits", "Use Ohm’s law to solve problems in series and parallel circuits."],
  ],
  "omar-khaled": [
    ["Functions and Their Graphs", "Explore domain, range and transformations through worked examples."],
    ["Introduction to Calculus", "Connect limits and derivatives to the slope of a curve."],
    ["Trigonometry Essentials", "Use the unit circle to solve equations and interpret periodic graphs."],
  ],
  "yasmin-ali": [
    ["Atomic Structure", "Compare atomic models and explain how electrons are arranged."],
    ["Chemical Bonding", "Predict whether a bond is ionic, covalent or metallic."],
    ["Balancing Chemical Equations", "Practice conserving atoms in three common reaction types."],
  ],
  "nour-adel": [
    ["Inside the Cell", "Identify organelles and explain how their functions support the cell."],
    ["Genetics and Inheritance", "Use Punnett squares to predict inherited traits."],
    ["Photosynthesis and Respiration", "Trace how energy and matter move through living organisms."],
  ],
};

export function demoCatalog() {
  return {
    name: "droosak-demo-catalog",
    configureServer(server) {
      server.middlewares.use("/api", (req, res) => {
        const url = new URL(req.url, "http://localhost");
        let data;

        if (req.method === "GET") {
          switch (url.pathname) {
            case "/educator":
              data = educators;
              break;
            case "/lectures": {
              const filter = url.searchParams.get("educatorId");
              data = Object.entries(courses).flatMap(([educatorId, entries]) => {
                if (filter && educatorId !== filter) return [];
                return entries.map(([title, description], index) => ({
                  _id: `${educatorId}-${index + 1}`,
                  educatorId,
                  title,
                  description,
                }));
              });
              break;
            }
            case "/session":
              data = { canManage: false };
              break;
            default:
              if (/^\/lectures\/[^/]+\/video$/.test(url.pathname)) data = { videoUrl: null };
          }
        }

        res.statusCode = data === undefined ? 404 : 200;
        res.setHeader("Content-Type", "application/json");
        res.setHeader("Cache-Control", "no-store");
        res.end(JSON.stringify(data ?? { message: "This action requires the live lecture API." }));
      });
    },
  };
}