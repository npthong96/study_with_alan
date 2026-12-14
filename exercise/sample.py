from openai import OpenAI

client = OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")  # the key is not checked
MODEL = "qwen2.5:1.5b"

# print([m.id for m in client.models.list().data])      # models you have pulled

# messages = [
#     {"role": "system", "content": "You are a friendly chatbot"}
# ]

# while True:
#     x = input("Enter your question: ")

#     if x.lower() == "quit":
#         break

#     messages.append({"role": "user", "content": x})

#     resp = client.chat.completions.create(
#         model=MODEL,
#         messages=messages,
#         temperature=0,
#         max_tokens=200
#     )

#     answer = resp.choices[0].message.content
#     print("Answer:", answer)

#     messages.append({"role": "assistant", "content": answer})

from openai import OpenAI

client = OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")  # Ollama on your computer
MODEL = "qwen2.5:1.5b"

def ask(messages, model=MODEL, **options):
    """Send messages to the model. Returns the full response."""
    return client.chat.completions.create(model=model, messages=messages, temperature=0, **options)

r = ask([{"role": "user", "content": "Hi"}])
print("prompt tokens:", r.usage.prompt_tokens, "| answer tokens:", r.usage.completion_tokens)
print(r.choices[0].message.content)