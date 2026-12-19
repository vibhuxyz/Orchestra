export const glyphs = {
  W: ["10101", "10101", "10101", "10101", "01110"],
  E: ["111", "100", "111", "100", "111"],
  A: ["111", "101", "111", "101", "101"],
  V: ["101", "101", "101", "101", "010"],
};
export const tasks = [
  [
    "Keyboard navigation",
    "Add keyboard shortcuts to the search results.",
    "I’ll check the existing search component and see how it handles focus before adding keyboard shortcuts.",
    "Added arrow key navigation and Escape to dismiss results.",
    "SearchField",
    "SearchResults",
    "useKeyboard",
  ],
  [
    "Checkout validation",
    "Validate the checkout form before submitting.",
    "I’ll trace how the checkout form handles incomplete addresses and add field-level feedback.",
    "Added inline validation and focused the first invalid field.",
    "CheckoutForm",
    "AddressField",
    "useValidation",
  ],
  [
    "Cart summary",
    "Show the item count next to the cart total.",
    "I’ll use the quantities already stored in the cart and check how the summary looks on small screens.",
    "Updated the total and handled singular and plural labels.",
    "CartTotal",
    "CartItem",
    "useCart",
  ],
  [
    "Review sign in",
    "Check the sign-in flow for expired sessions.",
    "I’ll inspect the session handler and its redirect behavior before changing the login form.",
    "Added a session expiry message and preserved the return URL.",
    "SignIn",
    "SessionNotice",
    "useAuth",
  ],
  [
    "Product filters",
    "Keep filters when going back to search.",
    "I’ll check how the search page stores filters and connect the selected values to the URL.",
    "Restored filters on back and forward navigation.",
    "Filters",
    "SearchPage",
    "useQuery",
  ],
];
export const roles = ["Planner", "Interface", "API", "Tests", "Reviewer"];
export const actions = [
  "Split the request into tasks",
  "Build the search field",
  "Connect the query endpoint",
  "Check keyboard navigation",
  "Inspect the combined diff",
];
