interface FeedbackResult {
    id: number;
    feedback: string;
    feedbackBy: string;
}
declare class AdminFeedbackService {
    provideFeedback(registrationId: number, feedback: string, userEmail: string): Promise<FeedbackResult>;
    private extractNameFromEmail;
}
declare const _default: AdminFeedbackService;
export default _default;
//# sourceMappingURL=adminFeedbackService.d.ts.map