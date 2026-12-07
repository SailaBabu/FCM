// DEMONSTRATION MATERIAL - sample program, not an official college or university resource.
// Module 4: try/catch/finally and a user-defined exception.
class InvalidAgeException extends Exception {
    InvalidAgeException(String message) { super(message); }
}

public class ExceptionDemo {
    static void checkAge(int age) throws InvalidAgeException {
        if (age < 18) throw new InvalidAgeException("Age must be 18 or above");
        System.out.println("Access granted");
    }

    public static void main(String[] args) {
        try {
            System.out.println(10 / 0);
        } catch (ArithmeticException e) {
            System.out.println("Cannot divide by zero");
        } finally {
            System.out.println("Cleanup done");
        }

        try {
            checkAge(15);
        } catch (InvalidAgeException e) {
            System.out.println("Error: " + e.getMessage());
        }
    }
}
