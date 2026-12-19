import { WardrobeSaveError } from "../../api/client";

export function saveSentence(e: unknown): string {
  if (e instanceof WardrobeSaveError) {
    if (e.status === 422) {
      if (e.detail === "size too long")
        return "The label size is too long. Use 12 characters at most.";
      if (e.detail === "unknown wearer")
        return "That person is not in this household any more. Choose another or Unassigned.";
      if (e.detail === "unknown evidence" || e.detail === "evidence is not an image")
        return "The photo was not accepted. Choose another photo.";
      if (e.detail === "invalid crop")
        return "The crop was not accepted. Use the whole photo or draw it again.";
      return "Some details were not accepted. Check them and try again.";
    }
    if (e.status === 413) return "This item is too large to save.";
    return "Could not save. Try again.";
  }
  return "Could not save. Try again.";
}
