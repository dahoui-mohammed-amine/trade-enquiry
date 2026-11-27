# Taskora enquiry workspace

Taskora is a two-sided local demo for Northline Plumbing and Ridgeline Roofing. Use Node.js 22.19 or newer. There are no package dependencies.

In the `trade-enquiry` directory, run:

```sh
npm start
```

Open [Taskora](http://127.0.0.1:4317/). Use the **Customer** and **Trader** links in the header to change views. You can also open the [trader inbox](http://127.0.0.1:4317/trader) and [customer enquiries](http://127.0.0.1:4317/enquiries) in separate tabs in the same browser.

## Demo walkthrough

1. As a customer, choose a business and use its website form, WhatsApp or email composer. Enter fictional details or load a sample, then send. **View conversation** opens the new enquiry and its acknowledgement.
2. As a trader, open the enquiry from the shared inbox. Use the business and status filters, search the queue, review activity, and send replies. Use **Resolve** when the enquiry is finished and **Reopen** to continue it. An empty inbox also offers **Load sample enquiries**.
3. In either view, continue the conversation. **Advance one day** simulates one check-in for enquiries that have had no replies. Open the enquiry’s **Activity** panel to see its owner alert and follow-up history.

## Live AI

In the trader inbox, select **Connect live AI**, paste an OpenAI API key and choose **Connect and analyse**. Taskora verifies the connection against the OpenAI Responses API using GPT-5.4 mini. Once connected, it reviews open enquiries, new enquiries and new conversation activity automatically. Its **AI review** includes urgency, service fit, a recommended action and a draft where relevant. Insert and edit a draft in the conversation, then choose **Send reply**. **Live AI settings** also lets you replace or disconnect the key.

Use fictional data. Connected analysis sends the business context, enquiry text, first name, postcode and recent messages to OpenAI and uses the connected project’s API balance. The key is held in local server memory for this browser session. Enquiries are shared across both roles in the same browser and survive page reloads. Restarting the local server clears the workspace and key. All customer messages, owner alerts and deliveries are simulated.

Run `npm test` to check enquiry handling, both roles, and the live analysis contract. API tests simulate OpenAI responses and use no API credits.
