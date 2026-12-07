// DEMONSTRATION MATERIAL - sample program, not an official college or university resource.
// Module 3: implementing an interface in more than one class.
interface Drawable {
    void draw();
    default void describe() { System.out.println("I can be drawn."); }
}

class Square implements Drawable {
    public void draw() { System.out.println("Drawing a square"); }
}

class Triangle implements Drawable {
    public void draw() { System.out.println("Drawing a triangle"); }
}

public class InterfaceDemo {
    public static void main(String[] args) {
        Drawable[] items = { new Square(), new Triangle() };
        for (Drawable d : items) {
            d.draw();
            d.describe();
        }
    }
}
