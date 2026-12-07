// DEMONSTRATION MATERIAL - sample program, not an official college or university resource.
// Module 2: overloading (compile time) and overriding (run time).
class Shape {
    double area() { return 0; }
}

class Circle extends Shape {
    private double r;
    Circle(double r) { this.r = r; }
    @Override double area() { return Math.PI * r * r; }
}

class Rectangle extends Shape {
    private double l, w;
    Rectangle(double l, double w) { this.l = l; this.w = w; }
    @Override double area() { return l * w; }
}

public class Polymorphism {
    static int add(int a, int b) { return a + b; }
    static double add(double a, double b) { return a + b; }

    public static void main(String[] args) {
        System.out.println(add(2, 3));
        System.out.println(add(2.5, 3.5));
        Shape[] shapes = { new Circle(2), new Rectangle(3, 4) };
        for (Shape s : shapes) System.out.println(s.area());
    }
}
