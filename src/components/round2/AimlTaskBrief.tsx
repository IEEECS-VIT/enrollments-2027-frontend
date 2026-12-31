const requirements = [
  "Perform data preprocessing and exploratory data analysis (EDA).",
  "Classify input text as biased or neutral.",
  "Identify different categories of bias, such as gender, racial, political, and social bias.",
  "Generate a confidence score for each prediction.",
  "Highlight words or phrases contributing to the detected bias using explainable AI techniques.",
  "Generate a neutral version of the biased text while preserving its original meaning.",
  "Evaluate the model using appropriate performance metrics.",
];

export function AimlTaskBrief() {
  return (
    <div className="mt-4 max-w-[70ch] space-y-5 text-sm leading-relaxed text-[#111111]">
      <p>
        With the increasing consumption of digital content, people are frequently exposed to biased information
        through news articles, social media posts, and AI-generated responses. Existing NLP systems can classify
        text but often struggle to identify subtle biases, explain their predictions, and provide unbiased alternatives.
      </p>
      <p className="font-semibold">
        How would you design and develop an AI-based system that detects bias in textual content, explains why
        the content is considered biased, and generates a more neutral version without altering its original meaning?
      </p>

      <section>
        <h4 className="font-display text-base font-bold">Requirements</h4>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          {requirements.map((requirement) => <li key={requirement}>{requirement}</li>)}
        </ol>
      </section>

      <p>
        <strong>Note:</strong> Participants are encouraged to explore and implement additional innovative features
        beyond the specified requirements. Such enhancements will be considered an added advantage during evaluation.
      </p>
      <p>
        <strong>Interesting Question:</strong> How can you ensure that the bias detection model does not introduce
        its own biases while detecting and correcting biased content?
      </p>

      <section>
        <h4 className="font-display text-base font-bold">Suggested Datasets:</h4>
        <a
          href="https://huggingface.co/datasets/Hate-speech-CNERG/hatexplain"
          className="mt-2 inline-block font-semibold text-[#38229E] underline underline-offset-2"
        >
          HateXplain Dataset
        </a>
        <h4 className="mt-4 font-display text-base font-bold">Load the dataset</h4>
        <p className="mt-2">
          Use the Hugging Face <code>datasets</code> library to download and load the HateXplain dataset into your Python environment.
        </p>
        <pre className="mt-2 max-w-full whitespace-pre-wrap break-words border-2 border-[#111111] bg-[#EAE6FF] p-3 text-xs leading-relaxed">
          <code>{`from datasets import load_dataset

# Download and load the HateXplain dataset

dataset = load_dataset("Hate-speech-CNERG/hatexplain")`}</code>
        </pre>
      </section>
    </div>
  );
}
