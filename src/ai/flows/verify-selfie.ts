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
      "A photo of the user's live selfie, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  idPhotoDataUri: z
    .string()
    .describe(
      "A photo from the user's ID, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type VerifySelfieInput = z.infer<typeof VerifySelfieInputSchema>;

const VerifySelfieOutputSchema = z.object({
  matchConfidence: z
    .number()
    .describe(
      'The confidence level that the selfie matches the ID photo, as a percentage (0-100).'
    ),
  isMatch: z
    .boolean()
    .describe(
      'Whether the selfie is considered a match to the ID photo based on a 90% confidence threshold.'
    ),
});
export type VerifySelfieOutput = z.infer<typeof VerifySelfieOutputSchema>;

export async function verifySelfie(input: VerifySelfieInput): Promise<VerifySelfieOutput> {
  return verifySelfieFlow(input);
}

const verifySelfiePrompt = ai.definePrompt({
  name: 'verifySelfiePrompt',
  input: {schema: VerifySelfieInputSchema},
  output: {schema: VerifySelfieOutputSchema},
  prompt: `You are an expert in facial recognition. Compare the two images provided. The first is a live selfie, and the second is a photo from an ID card.

Determine if they are the same person and provide a confidence score as a percentage from 0 to 100. A confidence score of 90% or higher is considered a match, so set isMatch to true in that case.

Selfie: {{media url=selfieDataUri}}
ID Photo: {{media url=idPhotoDataUri}}`,
});

const verifySelfieFlow = ai.defineFlow(
  {
    name: 'verifySelfieFlow',
    inputSchema: VerifySelfieInputSchema,
    outputSchema: VerifySelfieOutputSchema,
  },
  async input => {
    const {output} = await verifySelfiePrompt(input);
    return output!;
  }
);
