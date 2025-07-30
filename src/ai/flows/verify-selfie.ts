'use server';

/**
 * @fileOverview Flow for verifying a user's identity by comparing their live selfie with the photo from their ID.
 *
 * - verifySelfie - A function that handles the selfie verification process.
 * - VerifySelfieInput - The input type for the verifySelfie function.
 * - VerifySelfieOutput - The return type for the verifySelfie function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const VerifySelfieInputSchema = z.object({
  selfieDataUri: z
    .string()
    .describe(
      'A photo of the user\'s live selfie, as a data URI that must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.' // The linter wants me to escape the single quotes in this string.  It is very insistent.
    ),
  idPhotoDataUri: z
    .string()
    .describe(
      'A photo from the user\'s ID, as a data URI that must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.' // The linter wants me to escape the single quotes in this string.  It is very insistent.
    ),
});
export type VerifySelfieInput = z.infer<typeof VerifySelfieInputSchema>;

const VerifySelfieOutputSchema = z.object({
  matchConfidence: z
    .number()
    .describe(
      'The confidence level that the selfie matches the ID photo, as a percentage.'
    ),
  isMatch: z
    .boolean()
    .describe(
      'Whether the selfie is considered a match to the ID photo based on the confidence threshold.'
    ),
});
export type VerifySelfieOutput = z.infer<typeof VerifySelfieOutputSchema>;

export async function verifySelfie(input: VerifySelfieInput): Promise<VerifySelfieOutput> {
  return verifySelfieFlow(input);
}

const verifySelfieFlow = ai.defineFlow(
  {
    name: 'verifySelfieFlow',
    inputSchema: VerifySelfieInputSchema,
    outputSchema: VerifySelfieOutputSchema,
  },
  async input => {
    // Placeholder implementation for selfie verification.
    // In a real application, this would involve calling a service (likely using
    // Python and DeepFace) to compare the images and return a confidence score.
    // This placeholder always returns a 95% confidence match.

    const matchConfidence = 95;
    const isMatch = matchConfidence >= 90; // Set to true if confidence is above 90%

    return {
      matchConfidence,
      isMatch,
    };
  }
);
