import { useMutation } from '@tanstack/react-query';
import napiHttpHandler from '../napiHttpHandler';

/** What the panel sends to POST /feedback; the gateway emails it to the team. */
export interface FeedbackRequest {
    kind: 'bug' | 'feature' | 'waitlist';
    /** Required for bug and feature; up to 4000 characters. */
    message?: string;
    /** For waitlist: the product's English name. */
    product?: string;
    /** For waitlist: where to reach the person, when not their account email. */
    contactEmail?: string;
    page?: string;
    workspaceName?: string;
    language?: string;
    /** PNG, JPEG, WebP or GIF, up to 5 MB. */
    screenshot?: File | null;
}

export const feedbackService = {
    async send(request: FeedbackRequest): Promise<void> {
        const form = new FormData();
        for (const [key, value] of Object.entries(request)) {
            if (value instanceof File) form.append(key, value, value.name);
            else if (typeof value === 'string' && value.trim()) form.append(key, value);
        }
        await napiHttpHandler.post('/api/v1/aiot/feedback', form, { quiet: true });
    },
};

export function useSendFeedbackMutation() {
    return useMutation({
        mutationKey: ['sendFeedback'],
        mutationFn: (request: FeedbackRequest) => feedbackService.send(request),
    });
}
