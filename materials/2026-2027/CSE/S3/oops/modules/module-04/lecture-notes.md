# Module 4 — Exception Handling (Sample Notes)

> **DEMONSTRATION MATERIAL** — written as a sample for this portal. It is not an official college or university resource.

An **exception** is an event that disrupts normal program flow. Handling it keeps programs reliable.

## Keywords
- `try` — code that may throw.
- `catch` — handles a specific exception type.
- `finally` — always runs (cleanup).
- `throw` — raises an exception.
- `throws` — declares that a method may raise a checked exception.

```java
try {
    int x = 10 / 0;
} catch (ArithmeticException e) {
    System.out.println("Cannot divide by zero");
} finally {
    System.out.println("Done");
}
```

## Remember
- Catch the most specific exception first.
- Checked exceptions must be handled or declared; unchecked ones need not be.
- You can create your own exception by extending `Exception`.

See the sample program `ExceptionDemo.java`.
