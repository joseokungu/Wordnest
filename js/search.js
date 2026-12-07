// search.js - autocomplete for the search bar (uses a <datalist>)
import { fetchSuggestions } from "./api.js";
import { debounce } from "./utils.js";

export function initAutocomplete() {
  const input = document.querySelector("#word-input");
  const datalist = document.querySelector("#suggestions");
  if (!input || !datalist) return;

  let latestRequest = 0; // lets us ignore slow, outdated responses

  const update = debounce(async () => {
    const prefix = input.value.trim();
    if (prefix.length < 2) {
      datalist.replaceChildren();
      return;
    }

    const requestId = ++latestRequest;
    try {
      const words = await fetchSuggestions(prefix);
      if (requestId !== latestRequest) return; // a newer search already started

      datalist.replaceChildren(
        ...words.map((word) => {
          const option = document.createElement("option");
          option.value = word;
          return option;
        })
      );
    } catch (error) {
      console.warn("Autocomplete unavailable:", error); // never block the search
    }
  }, 300);

  input.addEventListener("input", update);
}
