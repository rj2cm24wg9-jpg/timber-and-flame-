const KEY = "tf-postcode";

/** Carries a checked postcode through to checkout, in this browser tab only. */
export function savePostcode(postcode: string) {
  try {
    sessionStorage.setItem(KEY, postcode);
  } catch {
    /* storage blocked: they just type it again */
  }
}

export function savedPostcode(): string {
  try {
    return sessionStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}
