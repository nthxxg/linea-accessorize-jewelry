# Return and refund

## Request a return

![Sequence diagram of a return request with photo upload](../../diagrams/sequence-return-refund.svg)

Source: [sequence-return-refund.puml](../../diagrams/sequence-return-refund.puml)

The files go from the browser straight to Cloudinary, so a large video does not pass through the backend.

## Decide and refund

![Sequence diagram of rejecting, approving and refunding a return](../../diagrams/sequence-return-refund-decision.svg)

Source: [sequence-return-refund-decision.puml](../../diagrams/sequence-return-refund-decision.puml)
