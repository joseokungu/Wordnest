// audio.js - play the dictionary audio, or the browser voice as a fallback

export function playWord(word, audioUrl) {
  if (audioUrl) {
    const audio = new Audio(audioUrl);
    audio.play().catch(() => speak(word)); // if the file fails, use the voice
    return;
  }
  speak(word);
}

function speak(word) {
  if (!("speechSynthesis" in window)) return;
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.lang = "en-US";
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}
