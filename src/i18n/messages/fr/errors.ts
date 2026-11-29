/** What the server says when an action fails. */
export const errors = {
  signInRequired: "Veuillez vous connecter",
  forbidden: "Accès refusé",
  rateLimited: "Trop de requêtes, réessayez dans un instant",
  invalidData: "Données invalides",
  unexpected: "Une erreur est survenue",
  alreadyExists: "Existe déjà",
  stillInUse: "Encore utilisé ailleurs, impossible de supprimer",
  invalidValue: "Valeur invalide",
  invalidId: "Identifiant invalide",
  notFound: "Introuvable",
  deliveryOff: "La livraison n'est pas proposée pour le moment",
  pickupOff: "Le retrait n'est pas proposé pour le moment",
  deliveryMinimum: "La livraison demande au moins {minimum} de commande",
  notCancellable: "Cette commande ne peut plus être annulée",
  transition: "Impossible de passer de « {from} » à « {to} »",
  orderChanged: "La commande a été modifiée entre-temps, actualisez la page",
  listChanged: "La liste a changé entre-temps, actualisez la page",
  uploadsOff: "L'envoi d'images n'est pas encore configuré",
  invalidImage: "Image invalide",
} as const;

/** Why an item can't be priced as chosen (shared by the configurators and checkout). */
export const pricing = {
  invalidOption: "Option invalide pour {item}",
  unavailable: "{item} n'est plus disponible",
  duplicateOption: "Option en double : {option}",
  invalidQuantity: "Quantité invalide pour {option}",
  sectionMin: "{section} : choisissez-en au moins {min}",
  sectionMax: "{section} : {max} au maximum",
  dealIncomplete: "{deal} : complétez tous les choix",
  dealDuplicate: "{deal} : choix en double",
  slotRequired: "{deal} : « {slot} » est obligatoire",
  slotInvalid: "{deal} : choix invalide pour « {slot} »",
  itemGone: "Cet article n'est plus disponible",
  dealGone: "Cette offre n'est plus disponible",
} as const;

/**
 * The app's own validation messages. Schemas name them by key ("validation.required"),
 * so one schema speaks every language; `{minimum}`/`{maximum}` come from the failed check.
 */
export const validation = {
  required: "Obligatoire",
  emptyCart: "Votre panier est vide",
  nameRequired: "Indiquez votre nom",
  addressRequired: "L'adresse est obligatoire pour une livraison",
  minAboveMax: "Le minimum doit être ≤ au maximum",
  optionsMin: "Ajoutez au moins une option",
  slotProductsMin: "Chaque choix doit proposer au moins un produit",
  slotsMin: "Ajoutez au moins un choix",
  endBeforeStart: "La fin doit être après le début",
  discount: "Réduction invalide",
  discountMin: "Au moins {minimum} %",
  discountMax: "{maximum} % au maximum",
  time: "Heure invalide, ex. 18:30",
  closesAtOpening: "La fermeture doit différer de l'ouverture",
  noFulfilment: "Proposez au moins la livraison ou le retrait",
  phone: "Utilisez 0612345678 ou le format international, ex. 212612345678",
  amount: "Montant invalide, ex. 45 ou 45,50",
} as const;
