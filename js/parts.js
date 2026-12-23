// The four parts of the study guide (Revision/00_Table_of_Contents.md).
export const PARTS = [
  { title: 'Part I. Foundations of Macroeconomic Modelling', chapters: [1, 2] },
  { title: 'Part II. Economic Growth and Intertemporal Models', chapters: [3, 4, 5, 6, 7] },
  { title: 'Part III. Advanced Dynamics and Business Cycles', chapters: [8, 9] },
  { title: 'Part IV. Synthesis and Comparative Analysis', chapters: [10] },
];
export const partOf = (n) => PARTS.find((p) => p.chapters.includes(n));
