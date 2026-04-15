Document Summarizer Project Summary

This document details the implementation of the MERN stack Document Summarizer, explicitly addressing the requested system capabilities:

Use LLM API

The application uses the official openai Node.js SDK to implement summarization. The backend initializes an OpenAI client utilizing the OPENAI_API_KEY environment variable. The generation relies on the gpt-3.5-turbo model to produce text completions based on the content parsed from uploaded .pdf or .docx files or raw text input.

Structured prompt

To govern the model's behavior and ensure consistent outputs, structured roles are used through the Chat Completions endpoint. A system prompt (You are a document summarizer. Provide a concise summary.) is injected before the parsed document text to anchor the LLM strictly to summarization parameters.

Prompt optimization

Prompts are optimized to be minimal yet highly descriptive, reducing unnecessary tokens while maintaining clarity. Instructions are kept deterministic and concise to guide the model toward producing structured and relevant summaries. Redundant context and verbose phrasing are avoided to improve efficiency and response quality.

Reduce tokens

Token usage is controlled by:

Truncating input text (text.substring(0, 5000))
Avoiding unnecessary prompt verbosity
Limiting response size using max_tokens
This ensures cost efficiency and prevents API failures due to token overflow.
Improve accuracy

Accuracy is improved through:

Clear system-level instructions
Controlled input preprocessing (cleaning extracted text)
Limiting ambiguous or noisy data before sending to the LLM
These steps help reduce hallucinations and ensure summaries remain relevant to the source content.
Output validation

Validations were added at multiple tiers:

Input text checking: Backend throws a 400 Bad Request if no valid text is parsed (!text.trim())
Response validation: Ensures the LLM output is non-empty and structured before sending it to the frontend
Token constraints: Prevents exceeding API limits
Error handling

Full try-catch structures wrap the server routes. Express dynamically captures:

File parsing errors (corrupted PDFs, unsupported formats)
LLM API failures
Frontend Axios interceptors handle:
401 Unauthorized → triggers secure logout
Other errors → show user-friendly alerts
Fallback response

A local fallback strategy is implemented inside the summarize.js route. If the OPENAI_API_KEY is missing or API fails:

The system uses an extractive summarization method (getSummaryBackup(text))
Returns the first three sentences
This ensures uninterrupted functionality even without external API access.
Add caching

To improve performance and reduce redundant API calls:

Frequently summarized documents are cached (e.g., using Redis or in-memory caching)
Cache keys are generated using document hash/content signature
This avoids recomputation for identical inputs and improves system scalability.
Reduce latency

Latency is minimized by:

Using asynchronous processing for file parsing and API calls
Implementing caching for repeated requests
Reducing payload size (token optimization)
Avoiding unnecessary backend processing steps
These optimizations ensure faster response times and better user experience.
Logging

Server-side logging is implemented using scoped console.error() within catch blocks:

Captures detailed stack traces (pdf parsing, DB errors, API failures)
Helps in debugging and monitoring
Frontend masks technical errors and displays clean UI messages to users.