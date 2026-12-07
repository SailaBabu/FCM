# Module 2 — Polymorphism (Sample Notes)

> **DEMONSTRATION MATERIAL** — written as a sample for this portal. It is not an official college or university resource.

Polymorphism means "many forms": one name, different behaviour.

## Compile-time polymorphism (method overloading)
Same method name, different parameter lists, resolved by the compiler.

## Run-time polymorphism (method overriding)
A subclass provides its own version of an inherited method. The method that runs is chosen by the **actual object type** at run time.

```java
Shape s = new Circle(2.0);
System.out.println(s.area());   // calls Circle's area()
```

## Remember
- Use `@Override` so the compiler checks your override.
- Overloading cannot be done by return type alone.
- Fields are not polymorphic; only instance methods are.

See the sample program `Polymorphism.java`.
