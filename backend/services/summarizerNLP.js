// services/summarizerNLP.js

let pipeline = null;
let summarizer = null;

async function loadModel() {
  if (!pipeline) {
    const transformers = await import("@xenova/transformers");
    pipeline = transformers.pipeline;
  }

  if (!summarizer) {
    summarizer = await pipeline(
      "summarization",
      "Xenova/distilbart-cnn-6-6"
    );
  }
}

async function summarizeReclamations(recs) {
  if (!summarizer) await loadModel();

  const text = recs.map(r => r.description).join(". ");

  if (text.length < 20) {
    return "Pas assez de données pour générer un résumé.";
  }

  const result = await summarizer(text, {
    max_length: 80,
    min_length: 20,
  });

  return result[0].summary_text;
}

module.exports = { summarizeReclamations };