# Privacy operations

Owner: designate a Benvora operator responsible for privacy requests at hello@benvora.com before launch.

## Enquiries

Review new enquiries and mark active discussions in progress. Mark an enquiry closed when discussion ends. When using the changeStatus mutation, closing records the closure time and reopening clears it. If working directly in the Convex dashboard, set closedAt to the closure time in Unix milliseconds when closing and clear it when reopening. Existing closed records without closedAt are excluded from automatic deletion until reviewed and dated.

The daily Convex job removes closed enquiries 90 days after closedAt. This is a proposed business retention period, not a statutory deadline. Before closing a record, confirm that no active follow-up remains. Set retentionHold to true where a legal or contractual hold applies. Review holds periodically and remove them when no longer needed. The job excludes held records. Client contracts and records require a separate retention schedule based on applicable law and agreements.

The internal retention:deleteEnquiry mutation supports verified deletion requests. Check holds and legal obligations first. Deletion is permanent in the application. Review provider backup retention and any copies in email or other systems separately. Monitor cron failures and confirm deletion in the dashboard.

## Privacy requests

Log the request securely, acknowledge receipt and verify identity proportionately. Locate records by email, assess the request and any legal exceptions, correct or delete where appropriate, and communicate the outcome. Review connected systems and processor copies. Escalate unresolved requests to the designated privacy owner. Avoid retaining unnecessary identity documents.

## Security incidents

Restrict access and contain the incident. Preserve relevant evidence securely, record the timeline and affected data, and notify the responsible Benvora lead immediately. Assess harm and applicable reporting duties with counsel. Notify affected individuals and authorities within applicable deadlines. Coordinate with providers, document remediation and review access controls after recovery.

## Launch checks

Confirm the production deployment includes the cron and schema. Check provider contracts, access permissions, backup settings, hosting locations and analytics configuration. Test with synthetic records in a non-production deployment. Confirm the legal entity name and monitored contact email. Review the notified DPDP commencement dates and applicable IT Act/SPDI obligations with Indian counsel.
