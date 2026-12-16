// ==========================================================
// Ustawienia strony – to jedyny plik, który trzeba zmieniać
// przy podłączaniu formularza RSVP.
// ==========================================================
window.WEDDING = {
  // Początek ślubu (czas polski letni = UTC+02:00)
  date: "2027-07-09T15:00:00+02:00",

  // Termin potwierdzenia przybycia (formularz działa też po nim)
  rsvpDeadline: "2027-06-06T23:59:59+02:00",

  // Adres Google Apps Script (Wdróż → Aplikacja internetowa → URL).
  // Gdy jest pusty i strona działa lokalnie (localhost / domowa sieć), formularz jest w trybie DEMO:
  // nic nie jest wysyłane, odpowiedź widać w konsoli (F12), a ?g=demo pokazuje przykładowe zaproszenie.
  // Na prawdziwej stronie pusty adres = formularz pokazuje gościom błąd (nie udaje zapisu).
  appsScriptUrl: "https://script.google.com/macros/s/AKfycbyq-xi0aGCqU5isGjwRLn-YxUjlRhOuQ7WFypxPLbIOndRw3zTwROvMnRxDOTaII4PFjA/exec",
};
