import type { ContactMethod, LiftInterest } from "~~/shared/schemas/consultation";

export type { ContactMethod, LiftInterest };

export const useConsultationModal = () => {
  const open = useState<boolean>("consultation-modal-open", () => false);
  const selectedProduct = useState<LiftInterest>(
    "consultation-modal-product",
    () => "Not Sure Yet — Help Me Choose",
  );
  const selectedContactMethod = useState<ContactMethod>(
    "consultation-modal-contact-method",
    () => "Phone Call",
  );
  const preselectVeteranSpecial = useState<boolean>(
    "consultation-modal-veteran-special",
    () => false,
  );

  const openConsultation = (options?: {
    product?: LiftInterest;
    contactMethod?: ContactMethod;
    veteranSpecial?: boolean;
  }) => {
    selectedProduct.value = options?.product ?? "Not Sure Yet — Help Me Choose";
    selectedContactMethod.value = options?.contactMethod ?? "Phone Call";
    preselectVeteranSpecial.value = Boolean(options?.veteranSpecial);
    open.value = true;
  };

  return {
    open,
    selectedProduct,
    selectedContactMethod,
    preselectVeteranSpecial,
    openConsultation,
  };
};
