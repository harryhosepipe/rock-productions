import { expect, test } from "vite-plus/test";
import { contactDetailsInitialValue, validatePhoneNumber } from "./contactDetails";

test.each([
  contactDetailsInitialValue.primaryPhone,
  contactDetailsInitialValue.secondaryPhone,
  "+44 (0)20 7946 0958",
  "+1 212-555-0123",
  undefined,
  "",
])("accepts an international phone number or an empty optional field: %s", (value) => {
  expect(validatePhoneNumber(value)).toBe(true);
});

test.each([
  "2735 9999",
  "00356 2735 9999",
  "+356 call me",
  "+123",
  "+0123456789",
  "+1234567890123456",
])("explains how to fix an invalid phone number: %s", (value) => {
  expect(validatePhoneNumber(value)).toContain("country code");
});
