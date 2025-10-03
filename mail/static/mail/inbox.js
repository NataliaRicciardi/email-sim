document.addEventListener('DOMContentLoaded', function() {

  // Use buttons to toggle between views
  document.querySelector('#inbox').addEventListener('click', () => load_mailbox('inbox'));
  document.querySelector('#sent').addEventListener('click', () => load_mailbox('sent'));
  document.querySelector('#archived').addEventListener('click', () => load_mailbox('archive'));
  document.querySelector('#compose').addEventListener('click', () => compose_email());

  // Send Mail onclick
  document.querySelector('#compose-form').onsubmit = () => {
    send_email();
    return false;
  }

  // By default, load the inbox
  load_mailbox('inbox');
});

function compose_email(email_r_id = null) {

  // Show compose view and hide other views
  document.querySelector('#emails-view').style.display = 'none';
  document.querySelector('#content-view').style.display = 'none';
  document.querySelector('#compose-view').style.display = 'block';

  // Get composition fields
  const recipients = document.querySelector('#compose-recipients');
  const subject = document.querySelector('#compose-subject');
  const body = document.querySelector('#compose-body');
  
  // Clear out composition fields if not replying
  if (!email_r_id) {
    document.querySelector('#compose-title').innerHTML = 'New Email';
    
    recipients.value = '';
    recipients.disabled = false;

    subject.value = '';
    subject.disabled = false;

    body.value = '';
  }
  // If replying
  else {
    document.querySelector('#compose-title').innerHTML = 'Reply';
    
    // fetch info about the email
    fetch(`/emails/${email_r_id}`)
    .then(response => response.json())
    .then(email => {
      console.log(email) // for debug

      // autofill fields
      recipients.value = email['sender'];
      recipients.disabled = true;

      const email_strt = email['subject'].slice(0, 4);
      if (email_strt !== 'Re: ') {
        subject.value = 'Re: ' + email['subject'];
      }
      else {
        subject.value = email['subject'];
      }
      subject.disabled = true;

      body.value = `On ${email['timestamp']}, ${email['sender']} wrote: ${email['body']}`;
    });
  }
}

function load_mailbox(mailbox) {
  
  // Show the mailbox and hide other views
  document.querySelector('#emails-view').style.display = 'block';
  document.querySelector('#content-view').style.display = 'none';
  document.querySelector('#compose-view').style.display = 'none';

  // Show the mailbox name
  document.querySelector('#emails-view').innerHTML = `<h3>${mailbox.charAt(0).toUpperCase() + mailbox.slice(1)}</h3>`;

  // Get emails for that mailbox
  fetch(`/emails/${mailbox}`)
  .then(response => response.json())
  .then(emails => {
    console.log(emails);

    for (let email of emails) {
      const div = document.createElement('div');
      div.className = 'email-case';

      if (email['read']) {
        div.classList.add('read');
      }

      for (let i = 1; i <= 3; i++) {
        const innerDiv = document.createElement('div');

        switch (i) {
          case 1:
            innerDiv.className = 'email-address';
            innerDiv.innerHTML = email['sender'];
            break;
          case 2:
            innerDiv.className = 'email-subject';
            innerDiv.innerHTML = email['subject'];
            break;
          case 3:
            innerDiv.className = 'email-date';
            innerDiv.innerHTML = email['timestamp'];
            break;
        }

        div.appendChild(innerDiv);
      }

      div.addEventListener('click', () => {
        view_email(email['id'], mailbox);
      })

      document.querySelector('#emails-view').append(div);

    }
  });
}

function send_email() {
  
  // Get the user's inputs
  const recipients = document.querySelector('#compose-recipients').value;
  const subject = document.querySelector('#compose-subject').value;
  const body = document.querySelector('#compose-body').value;

  // POST to emails with info
  fetch('/emails', {
    method: 'POST', 
    body: JSON.stringify({
      recipients: recipients, 
      subject: subject,
      body: body
    }),
    headers: {
      "Content-Type": "application/json"
    }
  })
  .then(response => response.json())
  .then(result => {
    console.log(result);
  })
  .then(() => {
    load_mailbox('sent');
  })
  .catch(error => {
    console.log('Error: ', error);
  });
}

function view_email(email_id, mailbox) {
  
  // Show the content view and hide other views
  document.querySelector('#emails-view').style.display = 'none';
  document.querySelector('#content-view').style.display = 'block';
  document.querySelector('#compose-view').style.display = 'none';

  // Get all information about the email
  fetch(`/emails/${email_id}`)
  .then(response => response.json())
  .then(email => {
    console.log(email);

    // Display email info 
    document.querySelector('#from').innerHTML = email['sender'];
    document.querySelector('#to').innerHTML = email['recipients'];
    document.querySelector('#subject').innerHTML = email['subject'];
    document.querySelector('#timestamp').innerHTML = email['timestamp'];

    document.querySelector('#email-body').innerHTML = email['body'];

    // Modify Button if Archived, and Email isn't in sent
    const archive_button = document.querySelector('#archive');
    const reply_button = document.querySelector('#reply');
    
    if (mailbox == 'sent') {
      archive_button.style.display = 'none';
      reply_button.style.display = 'none';
    }
    else {
      archive_button.style.display = 'inline-block';
      reply_button.style.display = 'inline-block';

      if (email['archived']) {
        archive_button.textContent = 'Remove From Archived';
      }
      else {
        archive_button.textContent = 'Archive';
      }

      // Archive or Remove Onclick
      archive_button.onclick = () => {
        fetch(`/emails/${email_id}`, {
          method: 'PUT',
          body: JSON.stringify({
            archived: !email['archived']
          })
        })
        .then(() => {
          load_mailbox('inbox'); // redirect
        })
      };

      // Reply to emails
      reply_button.onclick = () => {
        compose_email(email_id);
      }
    }

    // Mark Email as Read
    if (!email['read']) {
      fetch(`/emails/${email_id}`, {
        method: 'PUT', 
        body: JSON.stringify({
          read: true
        })
      })
    }
  });
}