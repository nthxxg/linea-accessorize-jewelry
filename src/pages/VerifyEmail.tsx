import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { authService } from "@/services/authService";
import { getErrorMessage } from "@/services/apiClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Check from "lucide-react/dist/esm/icons/check";
import CircleX from "lucide-react/dist/esm/icons/circle-x";
import LoaderCircle from "lucide-react/dist/esm/icons/loader-circle";

type Status = "loading" | "success" | "error";

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<Status>("loading");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setErrorMsg("No verification token provided.");
      return;
    }

    authService
      .verifyEmail(token)
      .then(() => setStatus("success"))
      .catch((err) => {
        setStatus("error");
        setErrorMsg(getErrorMessage(err));
      });
  }, [token]);

  return (
    <div className="bg-muted flex min-h-svh flex-col items-center justify-center p-6 md:p-10 absolute inset-0 z-0 ">
      <div className="w-full max-w-lg">
        <Card className="overflow-hidden p-0 border-border">
          <CardContent className="p-6 md:p-8">
            <div className="flex flex-col gap-6 items-center text-center">

              {status === "loading" && (
                <>
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                    <LoaderCircle className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                  <div className="space-y-2">
                    <h1 className="text-2xl font-bold">Verifying your email...</h1>
                    <p className="text-muted-foreground text-balance">
                      Please wait while we confirm your email address.
                    </p>
                  </div>
                </>
              )}

              {status === "success" && (
                <>
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
                    <Check className="h-8 w-8 text-green-600 dark:text-green-400" />
                  </div>
                  <div className="space-y-2">
                    <h1 className="text-2xl font-bold">Email verified!</h1>
                    <p className="text-muted-foreground text-balance">
                      Your email has been successfully verified. You can now enjoy all features of your account.
                    </p>
                  </div>
                  <div className="flex flex-col gap-3 w-full">
                    <Button asChild className="w-full">
                      <Link to="/">Go to homepage</Link>
                    </Button>
                    <Link
                      to="/signin"
                      className="text-sm underline underline-offset-4"
                    >
                      Go to sign in
                    </Link>
                  </div>
                </>
              )}

              {status === "error" && (
                <>
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                    <CircleX className="h-8 w-8 text-red-600 dark:text-red-400" />
                  </div>
                  <div className="space-y-2">
                    <h1 className="text-2xl font-bold">Verification failed</h1>
                    <p className="text-muted-foreground text-balance">
                      {errorMsg || "The verification link is invalid or has expired."}
                    </p>
                  </div>
                  <div className="flex flex-col gap-3 w-full">
                    <Button asChild className="w-full">
                      <Link to="/signin">Go to sign in</Link>
                    </Button>
                    <p className="text-sm text-muted-foreground">
                      Need a new link?{" "}
                      <Link
                        to="/signin"
                        className="underline underline-offset-4"
                      >
                        Sign in and resend verification
                      </Link>
                    </p>
                  </div>
                </>
              )}

            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default VerifyEmail;
