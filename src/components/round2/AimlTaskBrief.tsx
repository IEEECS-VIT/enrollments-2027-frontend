const requirements = [
  "Perform data preprocessing and exploratory data analysis (EDA).",
  "Classify input text as biased or neutral.",
  "Identify categories of bias, such as gender, racial, political, and social bias.",
  "Generate a confidence score for each prediction.",
  "Use explainable AI techniques to highlight the words or phrases that contribute to the detected bias.",
  "Generate a neutral version of the biased text while preserving its original meaning.",
  "Evaluate the model using appropriate performance metrics.",
];

export function AimlTaskBrief() {
  return (
    <div className="mt-4 max-w-[70ch] space-y-5 text-sm leading-relaxed text-[#111111]">
      <p>
        News articles, social media posts, and AI-generated responses can expose readers to biased information.
        Existing NLP systems can classify text but often struggle to identify subtle biases, explain their
        predictions, and provide neutral alternatives.
      </p>
      <p className="font-semibold">
        Design and develop an AI system that detects bias in text, explains why the content is considered biased,
        and generates a more neutral version without changing its original meaning.
      </p>

      <section>
        <h4 className="font-display text-base font-bold">Requirements</h4>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          {requirements.map((requirement) => <li key={requirement}>{requirement}</li>)}
        </ol>
      </section>

      <p>
        <strong>Optional extensions.</strong> Explore additional features beyond the requirements.
        These enhancements can count in your favour during evaluation.
      </p>
      <p>
        <strong>Question to consider.</strong> How can you ensure your model avoids introducing its own biases
        when detecting and correcting biased content?
      </p>

      <section>
        <h4 className="font-display text-base font-bold">Suggested dataset</h4>
        <a
          href="https://huggingface.co/datasets/Hate-speech-CNERG/hatexplain"
          className="mt-2 inline-block font-semibold text-[#38229E] underline underline-offset-2"
        >
          HateXplain dataset
        </a>
        <h4 className="mt-4 font-display text-base font-bold">Load the dataset</h4>
        <p className="mt-2">
          Download <a
            href="https://github.com/hate-alert/HateXplain/blob/master/Data/dataset.json"
            className="font-semibold text-[#38229E] underline underline-offset-2"
          >dataset.json</a> from the authors’ repository. Load the records with the Hugging Face <code>datasets</code> library.
        </p>
        <pre className="mt-2 max-w-full whitespace-pre-wrap break-words border-2 border-[#111111] bg-[#EAE6FF] p-3 text-xs leading-relaxed">
          <code>{`import json
from datasets import Dataset

with open("dataset.json", encoding="utf-8") as file:
    records = json.load(file)

dataset = Dataset.from_list(list(records.values()))`}</code>
        </pre>
      </section>
    </div>
  );
}
