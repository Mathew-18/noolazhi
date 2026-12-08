"use strict";
const settings = window.NOOLAZHI;
const instagram = "https://www.instagram.com/noolazhi/";
const number = settings.whatsappNumber.trim();
const hasNumber = /^[1-9]\d{6,14}$/.test(number);
const announcement = document.querySelector("#announcement");
announcement.textContent = settings.announcement;
announcement.parentElement.hidden = !settings.announcement;
for (const anchor of document.querySelectorAll(".enquiry, .wacta")) {
  if (hasNumber) {
    const name = anchor.dataset.item;
    const note = name ? "Hello Noolazhi, I like the look “" + name + "”. Please share photos, prices and availability of current sarees." : "Hello Noolazhi, could I see your current sarees?";
    anchor.href = "https://wa.me/" + number + "?text=" + encodeURIComponent(note);
  } else if (anchor.matches(".enquiry")) {
    anchor.textContent += " on Instagram";
  }
}
if (hasNumber && document.querySelector("#orderHelp")) {
  document.querySelector("#orderHelp").textContent = "Start a WhatsApp conversation to confirm the piece, price and delivery details.";
}
const menu = document.querySelector("#menu");
menu.onclick = () => menu.setAttribute("aria-expanded", document.querySelector("#nav").classList.toggle("open"));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    menu.click();
    menu.focus();
  }
});
for (const opener of document.querySelectorAll("[data-open]")) {
  opener.onclick = () => {
    document.getElementById(opener.dataset.open).showModal();
    if (opener.dataset.open === "search") document.querySelector("#query").focus();
  };
}
for (const closer of document.querySelectorAll("[data-close]")) closer.onclick = () => closer.closest("dialog").close();
const query = document.querySelector("#query");
function search() {
  const results = document.querySelector("#results");
  const term = query.value.toLowerCase().trim();
  const matches = window.NOOLAZHI_SEARCH.filter(page => (page.title+" "+page.description).toLowerCase().includes(term));
  results.replaceChildren();
  for (const page of matches) {
    const anchor = document.createElement("a");
    anchor.href = page.url;
    anchor.textContent = page.title;
    results.append(anchor);
  }
  if (!matches.length) results.textContent = "No matches. Try a colour, a look name or “border”.";
}
query.addEventListener("input", search);
search();
const filters = [...document.querySelectorAll("[data-filter]")];
function filter(mood) {
  if (!filters.some(button => button.dataset.filter === mood)) mood = "All";
  let count = 0;
  for (const card of document.querySelectorAll("[data-mood]")) {
    card.hidden = mood !== "All" && card.dataset.mood !== mood;
    if (!card.hidden) count++;
  }
  for (const button of filters) button.setAttribute("aria-pressed",button.dataset.filter === mood);
  document.querySelector("#count").textContent = count + (count === 1 ? " look" : " looks");
}
if (filters.length) {
  const readMood = () => filter(new URLSearchParams(location.search).get("mood"));
  readMood();
  window.addEventListener("popstate", readMood);
  for (const button of filters) button.onclick = () => {
    const url = new URL(location.href);
    url.searchParams.set("mood", button.dataset.filter);
    history.pushState(null,"",url);
    readMood();
  };
}
const chatForm = document.querySelector("#chatForm");
const log = document.querySelector("#conversation");
const historyTurns = [];
function line(author, message) {
  const paragraph = document.createElement("p");
  const label = document.createElement("strong");
  label.textContent = author + " · ";
  paragraph.append(label, message);
  log.append(paragraph);
  log.scrollTop = log.scrollHeight;
}
if (!settings.chatEndpoint) {
  chatForm.hidden = true;
  line("Noolazhi","The AI concierge is offline. For personal styling or current sarees, message the boutique on Instagram.");
  const anchor = document.createElement("a");
  anchor.href = instagram;
  anchor.textContent = "Message @noolazhi";
  log.append(anchor);
} else {
  line("AI concierge","Ask me about saree colours, drapes and editorial looks. Your messages are sent to our AI provider. Please leave out personal and payment details.");
}
chatForm.onsubmit = async event => {
  event.preventDefault();
  const field = document.querySelector("#question");
  const question = field.value.trim();
  if (!question || chatForm.querySelector("button").disabled) return;
  const button = chatForm.querySelector("button");
  button.disabled = true;
  button.textContent = "Thinking…";
  line("You",question);
  field.value = "";
  try {
    const messages = [...historyTurns.slice(-4), {role:"user",content:question}];
    const response = await fetch(settings.chatEndpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages}),signal:AbortSignal.timeout(30000)});
    if (!response.ok) throw new Error(response.status === 429 ? "Please wait a minute before sending another message." : "The concierge could not connect. Please try again or contact the boutique.");
    const {reply} = await response.json();
    if (typeof reply !== "string" || !reply.trim()) throw new Error("The concierge received an empty reply. Please try again.");
    line("AI concierge",reply);
    historyTurns.push({role:"user",content:question},{role:"assistant",content:reply});
    if (historyTurns.length > 4) historyTurns.splice(0,2);
  } catch (error) {
    line("Noolazhi",error.name === "TimeoutError" ? "The request took too long. Please try again." : error.message);
    field.value = question;
  } finally {
    button.disabled = false;
    button.textContent = "Send message";
    field.focus();
  }
};

document.querySelectorAll("dialog").forEach(dialog => {
  dialog.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      dialog.close();
    }
  });
});
