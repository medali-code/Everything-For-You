// services/nlpService.js

let pipeline = null;
let sentimentModel = null;

async function loadModel() {
  if (!pipeline) {
    const transformers = await import("@xenova/transformers");
    pipeline = transformers.pipeline;
  }

  if (!sentimentModel) {
    sentimentModel = await pipeline(
      "sentiment-analysis",
      "Xenova/distilbert-base-uncased-finetuned-sst-2-english"
    );
  }
}

async function analyzeSentiment(text) {
  if (!sentimentModel) {
    await loadModel();
  }

  const result = await sentimentModel(text);

  return {
    label: result[0].label.toLowerCase(), // positive / negative
    score: result[0].score,
  };
}

module.exports = { analyzeSentiment };