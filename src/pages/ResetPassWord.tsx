import { ResetPasswordForm } from "@/components/auth/resetpassword-form";


const ResetPassWord = () => {
  return (
      <div className="bg-muted flex min-h-svh flex-col items-center justify-center p-6 md:p-10 absolute inset-0 z-0 bg-gradient-purple">
        <div className="w-full  max-w-lg">
          
          <ResetPasswordForm />
        </div>
      </div>
    );
  };

export default ResetPassWord;
