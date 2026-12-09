import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-background">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold tracking-tight text-foreground">404</h1>
        <p className="text-muted-foreground">This frequency is clear. No signal found.</p>
        <div className="pt-4">
          <Link href="/" className="text-sm font-medium text-primary hover:underline">
            Return to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
