// FAQ Chatbot script.js - modular and easy to read.
const chatWindow = document.getElementById('chat-window');
const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const apiKeyInput = document.getElementById('api-key-input');
const saveApiKeyButton = document.getElementById('save-api-key');

const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
const STORAGE_KEY = 'faq_chatbot_openai_key';
let unansweredQueries = [];

// Keep the API key in localStorage so it is not hard-coded into the public HTML/JS.
function getApiKey() {
  return localStorage.getItem(STORAGE_KEY) || '';
}

function saveApiKey(key) {
  if (key.trim()) {
    localStorage.setItem(STORAGE_KEY, key.trim());
  } else {
    localStorage.removeItem(STORAGE_KEY);
  }
}

function updateApiKeyInput() {
  apiKeyInput.value = getApiKey();
}

function saveApiKeyFromInput() {
  const newKey = apiKeyInput.value.trim();
  saveApiKey(newKey);
  if (newKey) {
    showSystemMessage('API key saved locally in the browser.');
  } else {
    showSystemMessage('API key removed. Enter a new key to continue.');
  }
}

function showSystemMessage(text) {
  const message = document.createElement('div');
  message.className = 'message bot';
  message.innerHTML = `<div class="bubble bot"><strong>System:</strong> ${text}</div>`;
  chatWindow.appendChild(message);
  scrollToBottom();
}

function addMessage(content, sender = 'bot') {
  const message = document.createElement('div');
  message.className = `message ${sender}`;
  const bubble = document.createElement('div');
  bubble.className = `bubble ${sender}`;
  bubble.textContent = content;
  message.appendChild(bubble);

  if (sender === 'bot') {
    const feedback = createFeedbackButtons(content);
    message.appendChild(feedback);
  }

  chatWindow.appendChild(message);
  scrollToBottom();
}

function createFeedbackButtons(answerText) {
  const container = document.createElement('div');
  container.className = 'feedback';
  container.innerHTML = `
    <span>Was this answer helpful?</span>
    <button type="button" class="thumb-up" aria-label="Helpful">👍</button>
    <button type="button" class="thumb-down" aria-label="Not helpful">👎</button>
  `;

  const [upButton, downButton] = container.querySelectorAll('button');
  upButton.addEventListener('click', () => captureFeedback(answerText, true, upButton, downButton));
  downButton.addEventListener('click', () => captureFeedback(answerText, false, downButton, upButton));

  return container;
}

function captureFeedback(answerText, isPositive, activeButton, otherButton) {
  activeButton.classList.add('active');
  otherButton.classList.remove('active');

  if (!isPositive) {
    saveUnansweredQuery(answerText);
    showSystemMessage('Feedback received. This answer will be reviewed for improvement.');
  } else {
    showSystemMessage('Thanks for your feedback!');
  }
}

function saveUnansweredQuery(text) {
  unansweredQueries.push({ text, timestamp: new Date().toISOString() });
  console.log('Unanswered queries:', unansweredQueries);
}

function scrollToBottom() {
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

function setLoadingMessage() {
  const loading = document.createElement('div');
  loading.className = 'message bot';
  loading.id = 'loading-message';
  loading.innerHTML = `<div class="bubble bot">Typing...</div>`;
  chatWindow.appendChild(loading);
  scrollToBottom();
}

function removeLoadingMessage() {
  const loading = document.getElementById('loading-message');
  if (loading) {
    loading.remove();
  }
}

async function fetchAnswer(question) {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('OpenAI API key is missing. Click "Set API Key" to add it.');
  }

  const body = {
    model: 'gpt-3.5-turbo',
    messages: [
      { role: 'system', content: 'You are a helpful FAQ chatbot. Give concise and polite answers.' },
      { role: 'user', content: question }
    ],
    temperature: 0.3,
    max_tokens: 300
  };

  const response = await fetch(OPENAI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI request failed: ${response.status} ${response.statusText} - ${errorText}`);
  }

  const data = await response.json();
  const answer = data?.choices?.[0]?.message?.content?.trim();
  return answer || null;
}

async function handleSubmit(event) {
  event.preventDefault();
  const question = userInput.value.trim();
  if (!question) return;

  addMessage(question, 'user');
  userInput.value = '';
  setLoadingMessage();

  try {
    const answer = await fetchAnswer(question);
    removeLoadingMessage();

    if (answer) {
      addMessage(answer, 'bot');
    } else {
      addMessage('Sorry, I could not find a good answer for that question. It will be saved for review.', 'bot');
      saveUnansweredQuery(question);
    }
  } catch (error) {
    removeLoadingMessage();
    addMessage(`Error: ${error.message}`, 'bot');
    saveUnansweredQuery(question);
  }
}

function initializeChat() {
  chatForm.addEventListener('submit', handleSubmit);
  saveApiKeyButton.addEventListener('click', saveApiKeyFromInput);
  updateApiKeyInput();

  if (!getApiKey()) {
    showSystemMessage('Please enter and save your OpenAI API key to begin.');
  } else {
    showSystemMessage('API key loaded. Start asking FAQ questions!');
  }
}

initializeChat();
