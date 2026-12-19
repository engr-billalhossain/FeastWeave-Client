import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export function AccountEntry({ register = false }: { register?: boolean }) {
  return (
    <div className="public-container grid flex-1 place-items-center py-14">
      <Card className="w-full max-w-md text-center sm:p-4">
        <CardHeader>
          <p className="mb-3 eyebrow text-gold">FeastWeave accounts</p>
          <h1 className="editorial text-4xl">{register ? "Register" : "Login"}</h1>
        </CardHeader>
        <CardContent>
          <p className="mb-6 text-muted-foreground">
            {register ? "Registration isn’t open yet." : "Login isn’t available yet."} You can still
            discuss your event with our team.
          </p>
          <Button asChild className="w-full rounded-full">
            <Link href="/contact">Contact us</Link>
          </Button>
          <Button asChild variant="link" className="mt-2">
            <Link href={register ? "/login" : "/register"}>{register ? "Login" : "Register"}</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
