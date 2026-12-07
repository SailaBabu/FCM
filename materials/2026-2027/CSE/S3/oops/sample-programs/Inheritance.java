// DEMONSTRATION MATERIAL - sample program, not an official college or university resource.
// Module 1: single inheritance using extends and super.
class Employee {
    protected String name;
    Employee(String name) { this.name = name; }
    void show() { System.out.println("Employee: " + name); }
}

class Manager extends Employee {
    private double bonus;
    Manager(String name, double bonus) {
        super(name);
        this.bonus = bonus;
    }
    @Override
    void show() {
        super.show();
        System.out.println("Bonus: " + bonus);
    }
}

public class Inheritance {
    public static void main(String[] args) {
        new Manager("Asha", 5000).show();
    }
}
