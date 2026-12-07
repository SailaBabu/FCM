# Module 1 — OOP Concepts (Sample Notes)

> **DEMONSTRATION MATERIAL** — written as a sample for this portal. It is not an official college or university resource.

## Key ideas
- **Class**: a blueprint that describes data (fields) and behaviour (methods).
- **Object**: an instance of a class, created with `new`.
- **Abstraction**: expose what an object does, hide how it does it.
- **Encapsulation**: keep fields `private` and expose controlled access through methods.
- **Inheritance**: a subclass reuses and extends a superclass using `extends`.

## Example
```java
class Student {
    private String name;
    Student(String name) { this.name = name; }
    String getName() { return name; }
}
```

## Remember
1. Constructors have the same name as the class and no return type.
2. `this` refers to the current object; `super` refers to the parent part.
3. Prefer private fields with getters/setters over public fields.

See the sample programs `BankAccount.java` and `Inheritance.java`.
