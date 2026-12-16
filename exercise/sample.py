from openai import OpenAI

client = OpenAI(base_url="http://localhost:11434/v1", api_key="ollama")
# For a cloud model instead: client = OpenAI()  (reads OPENAI_API_KEY), and a cloud model name.
MODEL = "qwen2.5:7b"

STRONG = """You sort messages for the support inbox of a Vietnamese online shop.
Labels:
- delivery: where is my order, late or lost parcels, shipping
- refund: returns, money back, broken or wrong items
- account: login, password, profile, phone number
- product: questions about a product before or after buying
- other: anything else, such as thanks or spam
Reply with exactly one label, in lower case, and nothing else."""

def chat(messages: list[dict], model: str = MODEL, temperature: float = 0, **kwargs) -> str:
    """Send messages, return the answer text."""
    r = client.chat.completions.create(
        model=model, messages=messages, temperature=temperature, **kwargs)
    return r.choices[0].message.content

def classify(message: str) -> str:
    return chat([{"role": "system", "content": STRONG},
                 {"role": "user", "content": message}]).strip().lower()

EXAMPLES = [
    ("Shipper làm vỡ cái ly, tôi muốn được hoàn tiền.", "refund"),
    ("Máy xay này có xay được đá không?", "product"),
    ("Đơn hàng giao chậm 3 ngày rồi.", "delivery"),
    ("Tôi quên mật khẩu, làm sao lấy lại?", "account"),
    ("Shop ơi cho mình hỏi thăm sức khỏe nha :)", "other"),
]

def few_shot_messages(system: str, examples: list[tuple[str, str]], message: str) -> list[dict]:
    messages = [{"role": "system", "content": system}]
    for text, label in examples:
        messages += [{"role": "user", "content": text},
                     {"role": "assistant", "content": label}]
    messages.append({"role": "user", "content": message})
    return messages

hard = "Tai nghe mới mua 2 ngày đã không sạc được pin."
print("zero-shot:", chat([{"role": "system", "content": STRONG},
                          {"role": "user", "content": hard}]))
print("few-shot: ", chat(few_shot_messages(STRONG, EXAMPLES, hard)))