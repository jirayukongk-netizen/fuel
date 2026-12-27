# Bank slips into Fuel (iPhone)

When you close SCB EASY or Krungthai NEXT, a Shortcut looks for a slip saved in the last 2 minutes.
No new slip: nothing happens. A new slip: the iPhone reads its text, Fuel logs the spend and a banner says what it logged.
A transfer to a person asks what it was for. Your own accounts aren't counted. The same slip is never logged twice.

## 1. Let the bank apps save slips
In each bank app, turn on the setting that saves the slip (e-slip) to Photos after a transfer, if it isn't on.

## 2. Make the shortcut "Fuel slip"
Shortcuts app > + (new shortcut), name it **Fuel slip**, then add these actions in order:

1. **Find Photos**: Filter > **Date Taken** > **is in the last** > **2 minutes**. Sort by **Date Taken**, **Latest First**. Limit on, **1** photo.
2. **If** > Photos > **does not have any value** > inside it: **Stop This Shortcut**. (Then End If.)
3. **Extract Text from Image** > Photos.
4. **Get Contents of URL**: `https://YOUR-FUEL-ADDRESS/api/slip`
   - Method **POST**
   - Headers: `x-sync-key` = your Fuel app key (the same one as in Fuel's ⚙️)
   - Request Body **JSON**: `text` (Text) = **Text from Image**
5. **Get Dictionary Value** > `say` from Contents of URL. **If** it **has any value** > **Show Notification** with the Dictionary Value. End If.
6. **Get Dictionary Value** > `ask` from Contents of URL (the first one, not the result of step 5). **If** it **has any value**:
   - **Get Dictionary Value** > `choices` from Contents of URL
   - **Choose from List** > Dictionary Value, prompt: the `ask` value
   - **Get Contents of URL**: the same address, POST, same header, JSON: `id` (Text) = `id` from the first Contents of URL, `for` (Text) = **Chosen Item**
   - **Get Dictionary Value** > `say` from that answer > **Show Notification**
   - End If.

## 3. Run it when a bank app closes
Shortcuts > **Automation** > **+** > **App** > Choose **SCB EASY** and **Krungthai NEXT** > tick **Is Closed** only >
**Run Immediately** > turn off **Notify When Run** > Next > pick **Fuel slip**.

## What Fuel does
| Slip | What happens |
| --- | --- |
| Shop, restaurant, PromptPay QR, bill | Logged with a category, a banner says so |
| Transfer to a person | Logged, then asks what it was for (or Not spending, which takes it off) |
| Between your own accounts | Not counted, a short banner says so |
| Wallet top-up (TrueMoney, ShopeePay...) | Logged once, asks if top-ups there count, and remembers |
| Not a slip, or a slip seen before | Nothing |
| Amount not readable | A banner asks you to log it in Fuel |

Only the slip's text goes to Fuel. Account numbers are taken out before Gemini reads it, and Fuel keeps
only scrambled fingerprints of slips (to stop doubles), never the slip text or account numbers.
