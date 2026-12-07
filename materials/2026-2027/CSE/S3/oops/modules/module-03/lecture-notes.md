# Module 3 — Interfaces (Sample Notes)

> **DEMONSTRATION MATERIAL** — written as a sample for this portal. It is not an official college or university resource.

An **interface** declares a contract: what methods a class must provide.

- A class `implements` one or more interfaces.
- Interface methods are public and abstract unless declared `default` or `static`.
- A class can implement many interfaces, but extend only one class.

```java
interface Printable { void print(); }
class Report implements Printable {
    public void print() { System.out.println("Report"); }
}
```

## Abstract class vs interface
- Abstract class: can hold state and constructors; single inheritance.
- Interface: describes capability; multiple implementation.

See the sample program `InterfaceDemo.java`.
