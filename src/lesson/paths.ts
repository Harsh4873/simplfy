export type StudyPath = {
  id: string;
  title: string;
  dek: string;
  domain: "stats" | "tb";
  ids: string[];
};

export const STUDY_PATHS: StudyPath[] = [
  {
    id: "stats-basics",
    title: "Statistics basics",
    dek: "Probability, expectation, the normal distribution, then tests and p-values.",
    domain: "stats",
    ids: [
      "stats-probability-axioms",
      "stats-expectation-variance",
      "stats-conditional-probability",
      "stats-bayes-theorem",
      "stats-bernoulli-binomial",
      "stats-law-of-large-numbers",
      "stats-normal-clt",
      "stats-t-distribution",
      "stats-sd-versus-se",
      "stats-qq-plot",
      "stats-hypothesis-testing",
      "stats-pvalue-versus-posterior",
      "stats-chi-square",
    ],
  },
  {
    id: "stats-spine",
    title: "Statistical models",
    dek: "Likelihood, nested tests, regression, Bayes, and hierarchical models.",
    domain: "stats",
    ids: [
      "stats-foundations",
      "stats-likelihood",
      "stats-lrt",
      "stats-ols-glm",
      "stats-bayesian",
      "stats-hierarchical",
    ],
  },
  {
    id: "tb-spine",
    title: "TB from the start",
    dek: "The organism, the lesion, diagnosis, rifampin and rpoB, first-line drugs, then sequencing for resistance.",
    domain: "tb",
    ids: ["tb-organism", "tb-granuloma", "tb-diagnosis", "tb-rifampin", "tb-first-line", "tb-wgs-dst"],
  },
  {
    id: "tb-methods",
    title: "TB lab and sequencing methods",
    dek: "TnSeq, essentiality, CRISPRi, resistance testing, and lineages.",
    domain: "tb",
    ids: [
      "tb-tnseq-transit",
      "tb-essentiality",
      "tb-cholesterol-catabolism",
      "tb-crispri-hypomorphs",
      "tb-pdst-versus-gdst",
      "tb-lineages-barcode",
      "tb-snp-thresholds",
    ],
  },
  {
    id: "tb-host",
    title: "Immunity and the lesion",
    dek: "Innate and adaptive immunity, primary and later disease, then the granuloma.",
    domain: "tb",
    ids: [
      "tb-innate-adaptive",
      "tb-tlr-nod",
      "tb-primary-postprimary",
      "tb-granuloma",
      "tb-dormancy-versus-persistence",
    ],
  },
];

export const FEATURED_IDS = [
  "tb-tnseq-transit",
  "tb-cholesterol-catabolism",
  "stats-bayesian",
  "tb-granuloma",
  "stats-hierarchical",
  "stats-normal-clt",
  "tb-essentiality",
  "stats-lrt",
  "tb-rifampin",
] as const;
