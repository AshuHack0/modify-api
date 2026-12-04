import { Injectable, Logger } from '@nestjs/common';
import { env } from '../../config/env';

/** Sends the "new enquiry" email and the optional CRM webhook. */
@Injectable()
export class NotifierService {
  private readonly log = new Logger('Notifier');

  async newEnquiry(enquiry: { reference: string; name: string }) {
    const { RESEND_API_KEY, ENQUIRY_NOTIFY_TO, CRM_WEBHOOK_URL } = env();
    if (!RESEND_API_KEY || !ENQUIRY_NOTIFY_TO) {
      this.log.warn(`Email not configured; enquiry ${enquiry.reference} stored but nobody was emailed.`);
    } else {
      // TODO(email): send with Resend (to ENQUIRY_NOTIFY_TO, plus a confirmation to the customer).
    }
    if (CRM_WEBHOOK_URL) {
      // TODO(crm): POST the enquiry to CRM_WEBHOOK_URL with a retry.
    }
  }
}
