import type { GarmentPatchBody, WardrobeGarment } from "../../api/client";
import type { Crop } from "./CropBox";

export type GarmentFormValues = {
  part: string | null;
  colour: string | null;
  colour2: string | null;
  size: string;
  wearer_id: string | null;
  display_name: string;
  evidence_id: string | null;
  crop: Crop | null;
};

const EPS = 1e-9;

export function garmentChanges(initial: WardrobeGarment, form: GarmentFormValues): GarmentPatchBody {
  const body: GarmentPatchBody = {};

  const initialName = (initial.display_name ?? "").trim();
  const formName = (form.display_name ?? "").trim();
  if (formName !== initialName) body.display_name = formName ? formName : null;

  const initialSize = (initial.size ?? "").trim();
  const formSize = (form.size ?? "").trim();
  if (formSize !== initialSize) body.size = formSize ? formSize : null;

  if (form.part != null && form.part !== initial.part) body.part = form.part;
  if (form.colour != null && form.colour !== (initial.colour ?? null)) body.colour = form.colour;

  const initialColour2 = initial.colour2 ?? null;
  const formColour2 = form.colour2 ? form.colour2 : null;
  if (formColour2 !== initialColour2) body.colour2 = formColour2;

  const initialWearer = initial.wearer_id ?? null;
  const formWearer = form.wearer_id ? form.wearer_id : null;
  if (formWearer !== initialWearer) body.wearer_id = formWearer;

  const storedEvidence = initial.photo?.evidence_id ?? null;
  const formEvidence = form.evidence_id ?? null;
  const photoChanged = formEvidence !== null && formEvidence !== storedEvidence;
  if (photoChanged) body.evidence_id = formEvidence as string;

  if (formEvidence !== null) {
    if (photoChanged) {
      if (form.crop) body.crop = form.crop;
    } else {
      const storedCrop = initial.photo?.crop ?? null;
      const formCrop = form.crop ?? null;
      if ((storedCrop === null) !== (formCrop === null)) {
        body.crop = formCrop;
      } else if (
        storedCrop &&
        formCrop &&
        (Math.abs(formCrop.x - storedCrop.x) > EPS ||
          Math.abs(formCrop.y - storedCrop.y) > EPS ||
          Math.abs(formCrop.w - storedCrop.w) > EPS ||
          Math.abs(formCrop.h - storedCrop.h) > EPS)
      ) {
        body.crop = formCrop;
      }
    }
  }

  return body;
}
