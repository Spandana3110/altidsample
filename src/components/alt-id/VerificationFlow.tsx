"use client";

import {useState, useTransition} from 'react';
import {useRouter} from 'next/navigation';
import {Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle} from '@/components/ui/card';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Textarea} from '@/components/ui/textarea';
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert';
import {StepIndicator} from './StepIndicator';
import {SelfieCapture} from './SelfieCapture';
import {Spinner} from '@/components/icons/Spinner';
import {useToast} from '@/hooks/use-toast';
import {createSimulatedJwt} from '@/lib/jwt';
import {DEMO_PUBLIC_KEYS} from '@/lib/public-keys';
import {extractInfoFromId, type ExtractInfoFromIdOutput} from '@/ai/flows/extract-info-from-id';
import {verifyUserAge} from '@/ai/flows/verify-user-age';
import {verifySelfie} from '@/ai/flows/verify-selfie';
import {AlertCircle, ArrowLeft, CheckCircle, UploadCloud, ShieldCheck, FileCheck2, UserCheck} from 'lucide-react';

type VerificationStep = 'welcome' | 'uploadId' | 'processingId' | 'captureSelfie' | 'processingSelfie' | 'success' | 'error';
type ProgressStep = 'upload' | 'selfie' | 'verified';

// A mock function to simulate digital signature verification
async function verifyDigitalSignature(file: File): Promise<{success: boolean; error?: string}> {
  console.log('Verifying digital signature for:', file.name);
  // Simulate network delay for a more realistic feel.
  await new Promise(resolve => setTimeout(resolve, 1500));

  // --- Start of Simulated Verification Logic ---
  // In a real application, you would use a library to parse the PDF's metadata
  // and perform cryptographic verification of the signature.

  // For this demo, we'll simulate this by creating a "mock metadata signature".
  // We'll use a simple hash of the file size to decide which key to "use" for the signature.
  // This gives us a deterministic way to simulate success and failure.
  const mockKeyIndex = file.size % (DEMO_PUBLIC_KEYS.length + 1); // +1 to allow for a failure case

  if (mockKeyIndex >= DEMO_PUBLIC_KEYS.length) {
    // This simulates a PDF that is not signed with any of our valid keys.
    console.error('Simulated failure: No valid public key found in mock metadata.');
    return {
      success: false,
      error: 'Invalid digital signature. The document may not be signed or the signature is corrupted.',
    };
  }

  const publicKeyUsed = DEMO_PUBLIC_KEYS[mockKeyIndex];
  console.log('Simulated success: Document appears to be signed with public key index:', mockKeyIndex);
  // Here, you would perform the actual crypto verification. We'll just return success.
  // `verify(publicKeyUsed, signature, fileContent)`
  // --- End of Simulated Verification Logic ---

  return {success: true};
}

function fileToDataUri(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function VerificationFlow() {
  const [step, setStep] = useState<VerificationStep>('welcome');
  const [progress, setProgress] = useState<ProgressStep>('upload');
  const [idImageFile, setIdImageFile] = useState<File | null>(null);
  const [idImageDataUri, setIdImageDataUri] = useState<string | null>(null);
  const [selfieImageDataUri, setSelfieImageDataUri] = useState<string | null>(null);
  const [extractedData, setExtractedData] = useState<ExtractInfoFromIdOutput | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isPending, startTransition] = useTransition();
  const {toast} = useToast();
  const router = useRouter();

  const handleIdUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIdImageFile(file);
    setStep('processingId');
    setProgress('upload');

    startTransition(async () => {
      try {
        const signatureResult = await verifyDigitalSignature(file);
        if (!signatureResult.success) {
          throw new Error(signatureResult.error || 'Invalid digital signature.');
        }

        const dataUri = await fileToDataUri(file);
        setIdImageDataUri(dataUri);

        const extracted = await extractInfoFromId({photoDataUri: dataUri});
        if (!extracted.name || !extracted.dateOfBirth) {
          throw new Error('Could not extract necessary information from the ID. Please try again with a clearer image.');
        }

        const ageVerification = await verifyUserAge({dateOfBirth: extracted.dateOfBirth, ageRequirement: 18});
        if (!ageVerification.isEligible) {
          throw new Error(`Verification failed. ${ageVerification.explanation || 'User does not meet age requirement.'}`);
        }

        setExtractedData(extracted);
        setStep('captureSelfie');
        setProgress('selfie');
      } catch (error) {
        console.error(error);
        const message = error instanceof Error ? error.message : 'An unknown error occurred during ID processing.';
        setErrorMessage(message);
        setStep('error');
        toast({
          variant: 'destructive',
          title: 'ID Verification Failed',
          description: message,
        });
      }
    });
  };

  const handleSelfieCapture = (dataUri: string) => {
    setSelfieImageDataUri(dataUri);
    setStep('processingSelfie');

    startTransition(async () => {
      if (!idImageDataUri) {
        setErrorMessage('ID image data is missing. Please start over.');
        setStep('error');
        return;
      }
      try {
        const selfieResult = await verifySelfie({selfieDataUri: dataUri, idPhotoDataUri: idImageDataUri});

        if (!selfieResult.isMatch || selfieResult.matchConfidence < 90) {
          throw new Error(`Selfie does not match the ID photo. Match confidence: ${selfieResult.matchConfidence.toFixed(1)}%. Please try again.`);
        }

        setStep('success');
        setProgress('verified');

        setTimeout(() => {
          router.push('/?verified=true');
        }, 4000);
      } catch (error) {
        console.error(error);
        const message = error instanceof Error ? error.message : 'An unknown error occurred during selfie verification.';
        setErrorMessage(message);
        setStep('error');
        toast({
          variant: 'destructive',
          title: 'Selfie Verification Failed',
          description: message,
        });
      }
    });
  };

  const resetFlow = () => {
    setStep('welcome');
    setProgress('upload');
    setIdImageFile(null);
    setIdImageDataUri(null);
    setSelfieImageDataUri(null);
    setExtractedData(null);
    setErrorMessage('');
  };

  const renderContent = () => {
    if (isPending || step.startsWith('processing')) {
      let text = 'Processing...';
      if (step === 'processingId') text = 'Verifying signature and extracting data...';
      if (step === 'processingSelfie') text = 'Comparing selfie with ID photo...';
      return (
        <div className="flex flex-col items-center justify-center text-center gap-4 py-16">
          <Spinner />
          <p className="text-muted-foreground animate-pulse">{text}</p>
        </div>
      );
    }
    switch (step) {
      case 'welcome':
        return (
          <>
            <CardHeader className="text-center">
              <CardTitle className="font-headline text-3xl">Verify Your Identity</CardTitle>
              <CardDescription>The process is fast, simple, and secure. It involves uploading your ID and taking a quick selfie.</CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <ShieldCheck className="mx-auto h-16 w-16 text-primary opacity-20" />
            </CardContent>
            <CardFooter>
              <Button onClick={() => setStep('uploadId')} className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
                Start Verification
              </Button>
            </CardFooter>
          </>
        );
      case 'uploadId':
        return (
          <>
            <CardHeader>
              <Button variant="ghost" size="sm" className="absolute left-4 top-4 text-muted-foreground" onClick={() => setStep('welcome')}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
              <CardTitle className="font-headline text-center pt-8">Upload Your ID</CardTitle>
              <CardDescription className="text-center">Please upload a clear, government-issued photo ID. Ensure the digital signature is valid.</CardDescription>
            </CardHeader>
            <CardContent>
              <label
                htmlFor="id-upload"
                className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted transition-colors"
              >
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <UploadCloud className="w-10 h-10 mb-3 text-muted-foreground" />
                  <p className="mb-2 text-sm text-muted-foreground">
                    <span className="font-semibold text-primary">Click to upload</span> or drag and drop
                  </p>
                  <p className="text-xs text-muted-foreground">PDF</p>
                </div>
                <Input id="id-upload" type="file" className="hidden" accept="application/pdf" onChange={handleIdUpload} />
              </label>
            </CardContent>
          </>
        );
      case 'captureSelfie':
        return (
          <>
            <CardHeader className="text-center">
              <CardTitle className="font-headline">Take a Live Selfie</CardTitle>
              <CardDescription>Position your face in the center of the frame. Make sure you're in a well-lit area.</CardDescription>
            </CardHeader>
            <CardContent>
              <SelfieCapture onSelfieCaptured={handleSelfieCapture} onRetry={resetFlow} />
            </CardContent>
          </>
        );
      case 'success':
        const jwt = createSimulatedJwt(
          {name: extractedData?.name, sub: 'user123', exp: Math.floor(Date.now() / 1000) + 60 * 60},
          '-----BEGIN PRIVATE KEY-----\nSIMULATED_PRIVATE_KEY\n-----END PRIVATE KEY-----'
        );
        return (
          <>
            <CardHeader className="items-center text-center">
              <CheckCircle className="h-16 w-16 text-green-500" />
              <CardTitle className="font-headline text-3xl">Verification Successful!</CardTitle>
              <CardDescription>You will be redirected back to our partner's site shortly.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-md border p-3">
                <UserCheck className="h-5 w-5 text-primary" />
                <span className="font-medium">{extractedData?.name}</span>
              </div>
              <div className="flex items-center justify-between rounded-md border p-3">
                <FileCheck2 className="h-5 w-5 text-primary" />
                <span className="font-mono text-sm">Identity Verified</span>
              </div>
              <div className="space-y-2 pt-2">
                <Label htmlFor="jwt" className="text-xs text-muted-foreground">
                  Redirect Token (JWT)
                </Label>
                <Textarea id="jwt" readOnly value={jwt} rows={4} className="text-xs font-mono bg-muted" />
              </div>
            </CardContent>
          </>
        );
      case 'error':
        return (
          <>
            <CardHeader className="items-center text-center">
              <AlertCircle className="h-16 w-16 text-destructive" />
              <CardTitle className="font-headline text-3xl">Verification Failed</CardTitle>
            </CardHeader>
            <CardContent>
              <Alert variant="destructive">
                <AlertTitle>Error Details</AlertTitle>
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            </CardContent>
            <CardFooter>
              <Button onClick={resetFlow} className="w-full" variant="outline">
                Try Again
              </Button>
            </CardFooter>
          </>
        );
    }
  };

  return (
    <Card className="w-full max-w-lg shadow-2xl relative overflow-hidden animate-fade-in-up">
      <div className="p-6 border-b">
        <StepIndicator currentStep={progress} />
      </div>
      {renderContent()}
    </Card>
  );
}
