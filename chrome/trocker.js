/* Here we want to find all the img tags with a tracker link in the current tab and expose them */
// Example YW target: <img src="https://ci6.googleusercontent.com/proxy/lksdjhlaksdjfhalksdfhj#https://t.yesware.com/t/klsjdhflaksfhd/sjdhaljsdfhlkj/spacer.gif" style="border:0px;width:0px;min-height:0px" width="0" height="0" class="CToWUd">
// Example SK target: <img src="https://ci4.googleusercontent.com/proxy/ldwgefqhgfhagsdfhavenbwvenasbvdasd#http://t.sidekickopen04.com/e1t/o/5/ASGHDFAHSGDFHAGFHJRWGEDCANSVC&amp;pi=aggfjrahwgvdnbsvdmad" style="display:none!important" height="1" width="1" class="CToWUd">
// Example MA target: <img src="https://ci4.googleusercontent.com/proxy/yutequetqwegsjfhdagsfdj#http://mandrillapp.com/track/open.php?u=3746289346&amp;id=9284352345v345h3459237059gfg" height="1" width="1" class="CToWUd" tracker="true" style="display: none;">
// Example MT target: <img width="0" height="0" src="https://ci5.googleusercontent.com/proxy/wuertwueyrwnervnasdasdhgasdhgajshdgasd#https://mailtrack.io/trace/mail/2938462983423h4d2d3hf4d2g3hf4d2hg34fd234.png" class="CToWUd" tracker="true" style="display: none;">

// Some constants
var trackedSignClass = 'trsgn';
const IMAGE_SELECTOR = 'img, [background], [style*="background-image"], [style*="background"][style*="url("]';

function queryImages(root) {
	return Array.from(root.querySelectorAll(IMAGE_SELECTOR)).filter(
		(el) => el.tagName === 'IMG' || getSrc(el) !== ''
	);
}

var resourceUrls = {
	trackedSign: chrome.runtime.getURL('img/tracked.png'),
	trackedSignR: chrome.runtime.getURL('img/trackedr.png'),
	tr1: chrome.runtime.getURL('img/tl.png'),
	tr2: chrome.runtime.getURL('img/td.png'),
	tr3: chrome.runtime.getURL('img/tr.png'),
	trClick: chrome.runtime.getURL('img/tlc.png'),
	trClickSusp: chrome.runtime.getURL('img/tdc.png'),
};

// Some global vars
var imageSrcsBU = '';
var trackerImageCntBU = 0;
var linkUrlsBU = '';
var trackLinkCntBU = 0;

var openEmailCount = null;
var composeEmailCount = null;

function addAttributeIfMissing(elem, attrib, value) {
	if (elem.getAttribute(attrib) === null) {
		elem.setAttribute(attrib, value);
	}
}

class Email {
	static getOpenEmails() {
		return [];
	}
	static getDraftEmails() {
		return [];
	}
	constructor(mainDOMElem) {
		this.mainDOMElem = mainDOMElem;
		this.proxifesImages = true;
	}
	getBody() {
		// Revise this to more specifically return the body of the email in each webmail
		return [this.mainDOMElem];
	}
	getUIElements() {
		return [];
	}
	getUIImages() {
		// Revise this to more specifically return the body of the email in each webmail
		return [];
	}
	getImages() {
		// Revise this to return images in the email body
		var bodyImages = this.getBody().map((b) => queryImages(b));
		var images = [].concat.apply([], bodyImages); // Merge images found from all body elements
		return images;
	}
	getLinks() {
		// Revise this to return links in the email body
		var bodyLinks = this.getBody().map((b) => Array.from(b.querySelectorAll('a')));
		var links = [].concat.apply([], bodyLinks); // Merge links found from all body elements
		return links;
	}
	getTrockerSign(showSign) {
		var trackedSign = this.getTrockerSignDOMElem(showSign);
		if (trackedSign !== null && !showSign) {
			trackedSign.parentElement.removeChild(trackedSign);
		}
		return trackedSign;
	}
	getTrockerSignDOMElem(showSign) {
		// Revise to create if needed and return the trocker sign in each webmail
		return null;
	}
	getAttribute(...args) {
		return this.mainDOMElem.getAttribute(...args);
	}
	setAttribute(...args) {
		return this.mainDOMElem.setAttribute(...args);
	}
	removeAttribute(...args) {
		return this.mainDOMElem.removeAttribute(...args);
	}
	imagesAreShown() {
		// If webmail disables images by default (e.g. gmail), revise to return false until images are shown
		return true;
	}
	addUIDebugClasses(val) {
		for (const elem of this.getBody()) {
			addAttributeIfMissing(elem, 'trecont', val);
		}
		for (const elem of this.getUIElements()) {
			addAttributeIfMissing(elem, 'treui', val);
		}
	}
}

class EmailGmail extends Email {
	static getOpenEmails() {
		var gmailUI = getGmailUI();
		if (gmailUI == 'main') {
			return Array.from(document.querySelectorAll('.h7')).map((a) => new EmailGmail(a)); // Normal view of conversations in Gmail
		} else if (gmailUI == 'print') {
			return Array.from(document.querySelectorAll('body')).map((a) => new EmailGmail(a)); // Print view of conversations in Gmail
		}
	}
	static getDraftEmails() {
		let elems = document.querySelectorAll('.M9'); // .M9 => compose elements
		return Array.from(elems).map((a) => new EmailGmailDraft(a)); // Compose windows (reply, forward, new message)
	}
	constructor(mainDOMElem) {
		super(mainDOMElem);
		this.gmailUI = getGmailUI();
	}
	getBody() {
		let elems = [];
		if (this.gmailUI === 'main') {
			elems = Array.from(this.mainDOMElem.querySelectorAll('.ii.gt'));
		} else if (this.gmailUI == 'print') {
			elems = Array.from(this.mainDOMElem.querySelectorAll('.maincontent'));
		}
		if (elems.length == 0) {
			elems = [this.mainDOMElem];
		}
		return elems;
	}
	getTrockerSignDOMElem(showSign) {
		// Revise to create if needed and return the trocker sign
		var trackedSign = null;
		if (this.gmailUI === 'main') {
			var trackedSign = this.mainDOMElem.querySelector('h3.iw img.' + trackedSignClass);
			if ((trackedSign === null || trackedSign.length < 1) && showSign) {
				trackedSign = createTrackedSign();
				//trackedSign.style.cursor = 'pointer';
				this.mainDOMElem.querySelector('h3.iw').appendChild(trackedSign);
			}
		}
		return trackedSign;
	}
	imagesAreShown() {
		return this.mainDOMElem.querySelector('div.ado') === null;
	}
}

class EmailGmailDraft extends Email {
	getImages() {
		// Exclude any signature images
		let images = super.getImages();
		var bodyImages = this.getBody().map((b) => Array.from(b.querySelectorAll('.gmail_signature img')));
		var ui_images = [].concat.apply([], bodyImages); // Merge images found from all body elements
		if (ui_images.length > 0) {
			// Remove draft UI elements that should not be processed (e.g. signatures)
			images = images.filter((el) => !ui_images.includes(el));
		}
		return images;
	}
}

class EmailInbox extends Email {
	static getOpenEmails() {
		return Array.from(document.querySelectorAll('.pA')).map((a) => new EmailInbox(a)); // Opened emails in inbox
	}
	static getDraftEmails() {
		return Array.from(document.querySelectorAll('.ae,.Bt.br')).map((a) => new EmailInboxDraft(a)); // Compose windows (reply, forward, new message)
	}
	getImages() {
		var proxyURL = 'googleusercontent.com/proxy';
		//images = this.mainDOMElem.querySelectorAll('img[src*="'+proxyURL+'"]'); // Opened emails in inbox
		return this.mainDOMElem.querySelectorAll('.he.s2 img'); // Opened emails in inbox
	}
	getTrockerSignDOMElem(showSign) {
		// Revise to create if needed and return the trocker sign
		var trackedSign = this.mainDOMElem.querySelector('.pF .m4 img.' + trackedSignClass);
		if ((trackedSign === null || trackedSign.length < 1) && showSign) {
			trackedSign = createTrackedSign();
			//trackedSign.style.cursor = 'pointer';
			this.mainDOMElem.querySelector('.pF .m4').appendChild(trackedSign);
		}
		return trackedSign;
	}
}

class EmailInboxDraft extends Email {
	getImages() {
		return this.mainDOMElem.querySelectorAll('.n7 img'); // Text part of draft emails in inbox
	}
}

class EmailOutlook extends Email {
	constructor(mainDOMElem) {
		super(mainDOMElem);
		this.proxifesImages = false;
	}
	static getOpenEmails() {
		// New Outlook (Fluent UI): anchor on the semantic mailMessageBodyContainer and walk up to the message container
		let bodyContainers = Array.from(document.querySelectorAll('[data-test-id="mailMessageBodyContainer"]'));
		if (bodyContainers.length > 0) {
			let seen = new Set();
			let emails = [];
			for (const bodyContainer of bodyContainers) {
				const emailElem =
					bodyContainer.closest('div.wide-content-host') ||
					bodyContainer.closest('div[data-itempart-id]') ||
					bodyContainer.closest('div[aria-expanded="true"]') ||
					bodyContainer;
				if (!seen.has(emailElem)) {
					seen.add(emailElem);
					emails.push(new EmailOutlook(emailElem));
				}
			}
			return emails;
		}
		// document.querySelectorAll('div.GjFKx') // Unopen emails
		let emails = Array.from(document.querySelectorAll('div.SlLx9, div.uy30y')).map((a) => new EmailOutlook(a)); // Opened emails in outlook, final version
		// Before updates ~Nov 2022
		if (!emails || !emails.length)
			emails = Array.from(document.querySelectorAll('div.QQC3U, div.iUOI8, div.SAW9N')).map(
				(a) => new EmailOutlook(a)
			); // Opened emails in outlook, final version
		// Before updates ~July 2022
		if (!emails || !emails.length)
			emails = Array.from(
				document.querySelectorAll(
					'div._2tQ4A3EnvULHEHV6E6FsrS, div._3BL964mseejjC_nzEeda9o, div._2FJRXKSranEP36X2Dy8lE3, div._2q-_UnTDGy-DErmixrz2IR'
				)
			).map((a) => new EmailOutlook(a)); // Opened emails in outlook, final version
		// Before updates ~Oct 2021
		if (!emails || !emails.length)
			emails = Array.from(
				document.querySelectorAll(
					'div._2le66D_cFAbkq67CrgZcmE, div._2Tgrtrj5ACwo2I6mKHcBME, ._2Dho5i6XHUaOnZOvgsp38a'
				)
			).map((a) => new EmailOutlook(a)); // Opened emails in outlook, final version
		// Before updates ~July 2019
		if (!emails || !emails.length)
			emails = Array.from(
				document.querySelectorAll(
					'div._3irHoMUL9qIdRXbrljByA-, div._2UEsN7oGn-H4ZnCcJIoc3Q, div._103ouDFSzMvKVjD0UYmJQh'
				)
			).map((a) => new EmailOutlook(a)); // Opened emails in outlook,final version
		if (!emails || !emails.length)
			emails = Array.from(document.querySelectorAll('div._2D1p6xUSTPdw8LYT59VKoE')).map(
				(a) => new EmailOutlook(a)
			); // Opened emails in outlook2, new beta
		if (!emails || !emails.length)
			emails = Array.from(document.querySelectorAll('div[autoid="_rp_3"]')).map((a) => new EmailOutlook(a)); // Opened emails in outlook alpha version
		return emails;
	}
	static getDraftEmails() {
		let emails = Array.from(document.querySelectorAll('.yz4r1, .r4JeH')).map((a) => new EmailOutlookDraft(a)); // Compose windows and print preview, current outlook
		if (!emails || !emails.length)
			emails = Array.from(document.querySelectorAll('div[id^="docking_DockingTriggerPart_"]')).map(
				(a) => new EmailOutlookDraft(a)
			); // Compose windows, semantic ID fallback
		// Before updates ~Nov 2022
		if (!emails || !emails.length)
			emails = Array.from(document.querySelectorAll('._17WvdmDfhREFqBNvlLv75X')).map(
				(a) => new EmailOutlookDraft(a)
			); // Compose windows
		// Before updates ~Oct 2021
		if (!emails || !emails.length)
			emails = Array.from(document.querySelectorAll('._29NreFcQ3QoBPNO3rKXKB0')).map(
				(a) => new EmailOutlookDraft(a)
			); // Compose windows
		// Before updates ~July 2019
		if (!emails || !emails.length)
			emails = Array.from(document.querySelectorAll('._2BCZP_W9VLRv-NN3SC1nnS')).map(
				(a) => new EmailOutlookDraft(a)
			); // Compose windows
		if (!emails || !emails.length)
			emails = Array.from(document.querySelectorAll('div._mcp_32')).map((a) => new EmailOutlookDraft(a)); // Compose windows in outlook2, new beta
		return emails;
	}
	getBody() {
		let bodyElems = this.mainDOMElem.querySelectorAll('[data-test-id="mailMessageBodyContainer"]');
		if (bodyElems.length === 0) {
			bodyElems = this.mainDOMElem.querySelectorAll(
				'.GNqVo,.SlLx9,.Q8TCC,.r4JeH,.uy30y,.XbIp4,.ulb23,.TiApU,._2Qk4AbDuWwkuLB005ds2jm,.QMubUjbS-BOly_BTHEZj7,.JWNdg1hee9_Rz6bIGvG1c,.uPjvZdP7b0tJmYcRO3HY9'
			);
		}
		if (bodyElems.length > 0) {
			return Array.from(bodyElems);
		} else {
			// make array with one element
			return [this.mainDOMElem];
		}
	}
	getUIElements() {
		let attachmentElems = this.mainDOMElem.querySelectorAll('[id^="MSG_"][id$="_ATTACHMENTS"]');
		if (attachmentElems.length === 0) {
			attachmentElems = this.mainDOMElem.querySelectorAll('.T3idP');
		}
		return attachmentElems;
	}
	getUIImages() {
		// Revise this to more specifically return the body of the email in each webmail
		const attachmentElems = this.getUIElements();
		if (attachmentElems.length > 0) {
			return [].concat.apply(
				[],
				Array.from(attachmentElems).map((b) => Array.from(b.querySelectorAll('img')))
			);
		} else {
			return [];
		}
	}
	getLinks() {
		var bodyLinks = this.getBody().map((b) => Array.from(b.querySelectorAll('a')));
		return [].concat.apply([], bodyLinks); // Merge links found from all body elements
	}
	getImages() {
		//var images = email.querySelectorAll('img[src*="'+proxyURL+'"]'); // Opened emails in Outlook
		if (
			this.mainDOMElem.className.indexOf('wide-content-host') > -1 || // New Outlook (Fluent UI)
			this.mainDOMElem.hasAttribute('data-itempart-id') || // New Outlook message container
			this.mainDOMElem.getAttribute('data-test-id') === 'mailMessageBodyContainer' || // New Outlook body container fallback
			this.mainDOMElem.querySelector('[data-test-id="mailMessageBodyContainer"]') !== null || // Any container wrapping new Outlook body
			this.mainDOMElem.className.indexOf('SlLx9') > -1 || // Main emails
			this.mainDOMElem.className.indexOf('Q8TCC') > -1 || // Popout
			this.mainDOMElem.className.indexOf('r4JeH') > -1 || // Print view
			this.mainDOMElem.className.indexOf('uy30y') > -1 || // Message history view
			this.mainDOMElem.className.indexOf('GNqVo') > -1 || // Quoted prior emails in an email
			// Before updates ~Nov 2022
			this.mainDOMElem.className.indexOf('QQC3U') > -1 || // Main emails
			this.mainDOMElem.className.indexOf('SI5jj') > -1 || // Popout
			this.mainDOMElem.className.indexOf('SAW9N') > -1 || // Print view
			// Before updates ~July 2022
			this.mainDOMElem.className.indexOf('_3BL964mseejjC_nzEeda9o') > -1 || // Main emails
			this.mainDOMElem.className.indexOf('_2FJRXKSranEP36X2Dy8lE3') > -1 || // Popout
			this.mainDOMElem.className.indexOf('_2q-_UnTDGy-DErmixrz2IR') > -1 || // Print view
			this.mainDOMElem.className.indexOf('_2tQ4A3EnvULHEHV6E6FsrS') > -1 || // Message history view
			// Before updates ~Oct 2021
			this.mainDOMElem.className.indexOf('_2le66D_cFAbkq67CrgZcmE') > -1 || // Main emails
			this.mainDOMElem.className.indexOf('_2Tgrtrj5ACwo2I6mKHcBME') > -1 || // Popout
			this.mainDOMElem.className.indexOf('_2Dho5i6XHUaOnZOvgsp38a') > -1
		) {
			// Print view
			var bodyImages = this.getBody().map((b) => queryImages(b));
			// Before updates ~July 2019
		} else if (
			this.mainDOMElem.className.indexOf('_3irHoMUL9qIdRXbrljByA-') > -1 ||
			this.mainDOMElem.className.indexOf('_103ouDFSzMvKVjD0UYmJQh') > -1 ||
			this.mainDOMElem.className.indexOf('_2UEsN7oGn-H4ZnCcJIoc3Q') > -1
		) {
			var bodyImages = this.getBody().map((b) => queryImages(b));
		} else if (this.mainDOMElem.className.indexOf('_2D1p6xUSTPdw8LYT59VKoE') > -1) {
			// beta
			var bodyImages = this.getBody().map((b) => queryImages(b));
		} else {
			var bodyImages = this.getBody().map((b) =>
				queryImages(b.parentElement.parentElement.parentElement.parentElement)
			);
		}
		var images = [].concat.apply([], bodyImages); // Merge images found from all body elements
		return images;
	}
	getTrockerSignParentElem() {
		let e = null;
		// New Outlook (Fluent UI)
		e = this.mainDOMElem.querySelector('[data-testid="SentReceivedSavedTime"]');
		if (e === null) {
			e = this.mainDOMElem.querySelector('[id^="MSG_"][id$="_DATETIME"]');
		}
		if (e !== null) {
			return e;
		}
		if (this.mainDOMElem.className.indexOf('SlLx9') > -1 || this.mainDOMElem.className.indexOf('Q8TCC') > -1) {
			e = this.mainDOMElem.querySelector('.t9ThB');
			if (e === null) {
				// Before 2024
				e = this.mainDOMElem.querySelector('.AvaBt');
			}
			// Before updates ~Nov 2022
		} else if (this.mainDOMElem.className.indexOf('QQC3U') > -1) {
			e = this.mainDOMElem.querySelector('.GtvxD');
			// Before updates ~July 2022
		} else if (this.mainDOMElem.className.indexOf('_3BL964mseejjC_nzEeda9o') > -1) {
			e = this.mainDOMElem.querySelector('._3HWDmPvwbfbJdx0zvu6Bve ');
			// Before updates ~Oct 2021
		} else if (this.mainDOMElem.className.indexOf('_2le66D_cFAbkq67CrgZcmE') > -1) {
			e = this.mainDOMElem.querySelector('._1Lo7BjmdsKZy3IMMxN7mVu');
			// Before updates ~July 2019
		} else if (
			this.mainDOMElem.className.indexOf('_3irHoMUL9qIdRXbrljByA-') > -1 || // Final version (main emails)
			this.mainDOMElem.className.indexOf('_103ouDFSzMvKVjD0UYmJQh') > -1
		) {
			// Final version (main emails in popout)
			e = this.mainDOMElem.querySelector('div._3BM5wlNLStI0usWYsOv9Ka');
		} else if (this.mainDOMElem.className.indexOf('_2UEsN7oGn-H4ZnCcJIoc3Q') > -1) {
			// Final version (message history, e.g. forwarded)
			e = this.mainDOMElem.querySelector('._3WKppjPonmzz8_LIjympNq');
			// Old beta versions
		} else if (this.mainDOMElem.className.indexOf('_2D1p6xUSTPdw8LYT59VKoE') > -1) {
			// outlook beta
			e = this.mainDOMElem.querySelector('div.EnHwYkExLYficI2goh5Zx');
		} else {
			e = this.mainDOMElem.querySelector('div._rp_m1 div._rp_38._rp_48');
		}
		return e;
	}
	getTrockerSignDOMElem(showSign) {
		// Revise to create if needed and return the trocker sign
		var trackedSign = null;
		let e = this.getTrockerSignParentElem();
		if (e !== null) {
			trackedSign = e.querySelector('img.' + trackedSignClass);
			if ((trackedSign === null || trackedSign.length < 1) && showSign) {
				trackedSign = createTrackedSign();
				trackedSign = setTrackedSignImage(trackedSign, false);
				//trackedSign.style.cursor = 'pointer';
				e.appendChild(trackedSign);
			}
		}
		return trackedSign;
	}
}

class EmailOutlookDraft extends Email {
	getBody() {
		const bodyElem = this.mainDOMElem.querySelectorAll(
			'.bAHScQgzLTvwiV2QXvzpa,._2kZu_nrsBS0LQbV-DFQuPl,._2_G1lB2DCB_6t73ZTT6vX3,._2Hl0t2u2yIjuWmfatKUaJ2'
		);
		if (bodyElem.length == 1) {
			return [bodyElem[0]];
		} else {
			return [this.mainDOMElem];
		}
	}
}

class EmailYMail extends Email {
	static getOpenEmails() {
		let emails = Array.from(document.querySelectorAll('[data-test-id="message-view"][data-test-expanded="true"]')).map(
			(a) => new EmailYMail(a)
		); // Opened emails in Yahoo
		if (emails.length === 0) {
			// Fallback to old selectors if no new ones found (e.g. classic mail)
			emails = Array.from(document.querySelectorAll('.m_Z12nDQf.D_F.ek_BB.ir_0,.V_GM.H_6D6F')).map(
				(a) => new EmailYMail(a)
			);
		}
		emails = emails.filter((e) => e.getBody().length !== 0); // Remove unopened emails
		return emails;
	}
	static getDraftEmails() {
		const drafts = Array.from(document.querySelectorAll('[data-test-id="editorWrapper"]')).map(
			(a) => new EmailYMailDraft(a)
		); // Compose windows (reply, forward, new message)
		const print_previews = Array.from(document.querySelectorAll('.ir_n')).map((a) => new EmailYMailDraft(a)); // Print preview
		return drafts.concat(print_previews);
	}
	getBody() {
		let body = Array.from(this.mainDOMElem.querySelectorAll('[data-test-id="message-view-body-content"],[data-test-id="rte"]'));
		if (body.length === 0) {
			body = Array.from(this.mainDOMElem.querySelectorAll('.msg-body,.d_6VdP')); // .d_6VdP => for compose views, .msg-body => for open emails and print view
		}
		return body;
	}
	getTrockerSignDOMElem(showSign) {
		// Revise to create if needed and return the trocker sign
		var trackedSign = null;
		trackedSign = this.mainDOMElem.querySelector('.D_F.en_0 img.' + trackedSignClass); // Old selector
		if (trackedSign === null || trackedSign.length < 1) {
			// Look for sign in new DOM location
			trackedSign = this.mainDOMElem.querySelector('[data-test-id="message-header"] img.' + trackedSignClass);
		}
		if (trackedSign === null || trackedSign.length < 1) {
			// Could be classic Yahoo mail
			trackedSign = this.mainDOMElem.querySelector('.N_dRA.D_X.q_52qC.mq_AQ img.' + trackedSignClass);
		}
		if ((trackedSign === null || trackedSign.length < 1) && showSign) {
			trackedSign = createTrackedSign();
			//trackedSign.style.cursor = 'pointer';
			let parentElem = this.mainDOMElem.querySelector('[data-test-id="message-header"]');
			if (!parentElem) {
				parentElem = this.mainDOMElem.querySelector('.o_h.D_F.em_0.E_fq7.ek_BB .D_F.en_0');
			}
			if (!parentElem) {
				// Classic Yahoo mail
				parentElem = this.mainDOMElem.querySelector('.N_dRA.D_X.q_52qC.mq_AQ');
			}
			if (parentElem) {
				parentElem.appendChild(trackedSign);
			}
		}
		return trackedSign;
	}
}

class EmailYMailDraft extends EmailYMail {}

function parseUrlParams(url) {
	var match,
		pl = /\+/g, // Regex for replacing addition symbol with a space
		search = /([^&=]+)=?([^&]*)/g,
		decode = function (s) {
			return decodeURIComponent(s.replace(pl, ' '));
		},
		query = url.slice(url.indexOf('?') + 1); // The query part of the url

	urlParams = {};
	while ((match = search.exec(query))) urlParams[decode(match[1])] = decode(match[2]);

	return urlParams;
}

function addTrockerMark(url, mark) {
	if (url.indexOf('?') > -1) {
		url = url.replace('?', '?' + mark + '&');
	} else {
		url = url + '?' + mark;
	}
	return url;
}

// returns true if str contains any of patterns in it
function multiMatch(str, patterns) {
	for (var i = 0; i < patterns.length; i++) {
		if (str.indexOf(patterns[i]) > -1) return true;
	}
	return false;
}

// Wrap an HTMLElement (wrapper) around each element in an HTMLElement array (elems).
// Usage Example of wrap
/*
var message = document.getElementById('message');
var div = document.createElement('div');
wrap(div, message);
*/
function wrap(wrapper, elms) {
	// Convert `elms` to an array, if necessary.
	if (!elms.length) elms = [elms];

	// Loops backwards to prevent having to clone the wrapper on the
	// first element (see `child` below).
	for (var i = elms.length - 1; i >= 0; i--) {
		var child = i > 0 ? wrapper.cloneNode(true) : wrapper;
		var el = elms[i];

		// Cache the current parent and sibling.
		var parent = el.parentNode;
		var sibling = el.nextSibling;

		// Wrap the element (is automatically removed from its current
		// parent).
		child.appendChild(el);

		// If the element had a sibling, insert the wrapper before
		// the sibling to maintain the HTML structure; otherwise, just
		// append it to the parent.
		if (sibling) {
			parent.insertBefore(child, sibling);
		} else {
			parent.appendChild(child);
		}
	}
}

// Moves children of an element up to be its siblings and removes the element
function unwrap(wrapper) {
	if (wrapper instanceof HTMLElement) {
		children = wrapper.children; // Get children

		for (var i = children.length - 1; i >= 0; i--) {
			// Move children to be siblings
			wrapper.parentNode.insertBefore(children[i], wrapper);
		}
		wrapper.remove(); // Remove wrapper
	}
}

function injectJSScript(elemName, src, elemId, cb) {
	var currentElem = document.getElementById(elemId);
	if (currentElem === null) {
		var j = document.createElement(elemName);
		j.src = src;
		j.setAttribute('id', elemId);
		(document.body || document.head || document.documentElement).appendChild(j);
	}
}

function injectInlineCSS(styleSheetId, content) {
	var currentStyleSheet = document.getElementById(styleSheetId);
	if (currentStyleSheet === null) {
		var css = document.createElement('style');
		css.type = 'text/css';
		css.innerHTML += content;
		css.setAttribute('id', styleSheetId);
		document.body.appendChild(css);
	}
}

function prepareCSSRules() {
	var styleSheetId = 'trexpsdstlsht';
	var currentStyleSheet = document.getElementById(styleSheetId);
	if (currentStyleSheet === null) {
		let content = '';
		content +=
			"span.trexpsd:before{position: absolute;content:'';background: url(" +
			resourceUrls['tr1'] +
			') 0 0 / 10px 10px no-repeat !important; width: 10px; height: 10px; pointer-events: none;} ';
		content +=
			"span.trexpsds:before{position: absolute;content:'';background: url(" +
			resourceUrls['tr2'] +
			') 0 0 / 10px 10px no-repeat !important; width: 10px; height: 10px; pointer-events: none;} ';
		content +=
			"span.trexpsdr:before{position: absolute;content:'';background: url(" +
			resourceUrls['tr3'] +
			') 0 0 / 10px 10px no-repeat !important; width: 10px; height: 10px; pointer-events: none;} ';
		content +=
			'span.trexpsd:empty, span.trexpsds:empty, span.trexpsdr:empty, span[title="trexpsdspnelm"]:empty, span[title="trexpsdspnelm"] :not(img){display:none !important;}';
		content +=
			'a.trexpsdl:hover, a.trexpsdl:hover *{cursor: url(' + resourceUrls['trClick'] + '), auto !important;}';
		content +=
			'a.trexpsdls:hover, a.trexpsdls:hover *{cursor: url(' +
			resourceUrls['trClickSusp'] +
			'), auto !important;}';
		injectInlineCSS(styleSheetId, content);
	}
}

function prepareDebugHLCSS(debug) {
	var styleSheetId = 'trdebughlstlsht';
	var currentStyleSheet = document.getElementById(styleSheetId);
	if (currentStyleSheet === null && debug) {
		let content = `
[trotrckrs] { background: rgb(128 0 0 / 20%) !important; }
[trotrckrs]::before {
	content: 'Open-email:';
	color: red;
	font-size: small;
    font-style: italic;
}
[trecont] { background: rgb(0 128 0 / 20%) !important; }
[trecont]::before {
	content: 'Email-content:';
	color: green;
	font-size: small;
    font-style: italic;
}
[treui] { background: rgb(0 0 128 / 20%) !important; }
[treui]::before {
	content: 'Email-ui:';
	color: blue;
	font-size: small;
    font-style: italic;
}
`;
		injectInlineCSS(styleSheetId, content);
	} else if ((currentStyleSheet !== null) & !debug) {
		currentStyleSheet.remove();
	}
}

// This function returns the environment we are running in
function getEnv(host = null) {
	if (!host) host = document.location.host;
	if (host == '' && document.referrer !== '') {
		// We are inside an iframe
		return 'iframe-in-' + getEnv(document.referrer);
	}
	if (host == '') return 'no-host iframe';
	if (host.indexOf('chat.google.com') > -1) return 'gchat';
	if (host.indexOf('mail.google.com') > -1) return 'gmail';
	if (host.indexOf('inbox.google.com') > -1) return 'inbox';
	if (host.indexOf('mail.live.com') > -1) return 'outlook';
	if (host.indexOf('outlook.live.com') > -1) return 'outlook2';
	if (host.indexOf('outlook.office365.com') > -1) return 'outlook2';
	if (host.indexOf('outlook.office.com') > -1) return 'outlook2';
	if (host.indexOf('outlook.cloud.microsoft') > -1) return 'outlook2';
	if (host.indexOf('mail.yahoo.com') > -1) return 'ymail';
	return '';
}

// This function returns the part of the Gmail UI we are in
function getGmailUI() {
	if (document.location.search.indexOf('view=pt') > -1) return 'print';
	if (document.location.search.indexOf('view=lg') > -1) return 'print';
	if (document.location.search.indexOf('view=dom') > -1) return 'dom';
	return 'main';
}

function getWebmailUrls(webmails) {
	let env = getEnv();
	let wmInfo = {
		name: '',
		matchUrls: [],
		whiteList: [],
		whiteListExcept: [],
	};
	for (let wm of webmails) {
		if ((wm.name && env === wm.name) || (wm.name === 'outlook' && env == 'outlook2')) {
			wmInfo = wm;
		}
	}
	return wmInfo;
}

// This function returns all open emails in the interface

function getOpenEmails() {
	var emails = [];
	var env = getEnv();
	if (env === 'gmail') {
		emails = EmailGmail.getOpenEmails();
	} else if (env === 'inbox') {
		emails = EmailInbox.getOpenEmails();
	} else if (env === 'outlook') {
		emails = Array.from(document.querySelectorAll('.ReadMsgContainer')).map((a) => new Email(a)); // Opened emails in outlook
	} else if (env === 'outlook2') {
		emails = EmailOutlook.getOpenEmails();
	} else if (env === 'ymail') {
		emails = EmailYMail.getOpenEmails();
	}
	if (emails.length != openEmailCount) {
		openEmailCount = emails.length;
		logEvent('detected ' + emails.length + ' open emails (env: "' + env + '")', false);
	}
	return emails;
}

// This function returns all draft emails in the interface, we don't want to block images in these
function getDraftEmails() {
	var emails = [];
	var env = getEnv();
	if (env === 'gmail') {
		emails = EmailGmail.getDraftEmails();
	} else if (env === 'iframe-in-gmail') {
		emails = EmailGmail.getDraftEmails();
	} else if (env === 'inbox') {
		emails = EmailInbox.getDraftEmails();
	} else if (env === 'outlook') {
		//emails = document.querySelectorAll('.ComposeMessage'); // Compose windows
		var cmpwin = Array.from(document.querySelectorAll('.ComposeMessage iframe.RichText')).map((a) => new Email(a)); // RichText Compose windows
		for (var ifi = 0; ifi < cmpwin.length; ifi++) emails.push(new Email(cmpwin[ifi].contentWindow.document.body));
	} else if (env === 'outlook2') {
		emails = EmailOutlook.getDraftEmails();
	} else if (env === 'ymail') {
		emails = EmailYMail.getDraftEmails();
	}
	if (emails.length != composeEmailCount) {
		composeEmailCount = emails.length;
		logEvent('detected ' + emails.length + ' compose inputs (env: "' + env + '")', false);
	}
	return emails;
}

function getUIWhitelistElems() {
	var elems = [];
	var env = getEnv();
	if (env === 'gmail') {
		var gmailUI = getGmailUI();
		if (gmailUI == 'main') {
			// Normal view of conversations in Gmail
			// Some selectors: .nH.oy8Mbf.qp: Header, .nH.oy8Mbf.aeN: Left bar, .nH.bAw: Right add-on bar with add-on icons, .bq9: right add-on load area
			elems = document.querySelectorAll('.nH.bAw, .bq9, .brC-aT5-aOt-bsf-Jw'); // Header, Left Bar, Right add-on bar
		}
	} else if (env === 'outlook2') {
		// Some selectors: [role="navigation"][aria-label="left-rail-appbar"] / .___1d1gxkh: Left bar, .___7y4pq70: Left bar app overflow box
		elems = document.querySelectorAll(
			'[role="navigation"][aria-label="left-rail-appbar"], .___1d1gxkh, .___7y4pq70, .___1s80610, .f17wyjut, .___mi5lus0, .ms-Icon-imageContainer, .Yd48r, .GssDD'
		); // Left Bar, Left bar app overflow box
	}
	return elems;
}

// This function gets return the proxy url of the environment
function getProxyURLs() {
	var env = getEnv();
	if (env === 'gmail' || env === 'gchat' || env === 'iframe-in-gmail' || env === 'inbox')
		return ['googleusercontent.com/proxy', 'googleusercontent.com/meips'];
	if (env === 'outlook') return ['mail.live.com/Handlers'];
	if (env === 'outlook2') return []; // Does not proxify
	if (env === 'ymail') return ['yusercontent.com/mail', 'ecp.yusercontent.com/mail'];
	return '';
}

// This function creates a trackedSign element
function createTrackedSign() {
	var trackedSign = document.createElement('img');
	trackedSign = setTrackedSignImage(trackedSign, true);
	trackedSign.setAttribute('class', trackedSignClass);
	//trackedSign.style.display = 'none';
	trackedSign.height = 12;
	trackedSign.width = 18;
	trackedSign.style.height = '12px';
	trackedSign.style.width = '18px';
	trackedSign.style.alignSelf = 'center';
	trackedSign.style.flexShrink = '0';
	trackedSign.style.boxSizing = 'content-box';
	trackedSign.style.verticalAlign = '0px';
	trackedSign.style.paddingLeft = '6px';
	return trackedSign;
}

function setTrackedSignImage(trackedSign, blocked = false) {
	trackedSign.src = resourceUrls[blocked ? 'trackedSign' : 'trackedSignR'];
	return trackedSign;
}

function getUnproxifiedUrl(src) {
	var proxyURLs = getProxyURLs();
	for (const proxyURL of proxyURLs) {
		if (src.indexOf(proxyURL)) {
			if (env === 'gmail' || env === 'gchat' || env === 'iframe-in-gmail' || env === 'inbox') {
				if (src.indexOf('#') > -1) {
					return src.split('#')[1];
				}
			} else if (env === 'outlook' || env === 'outlook2' || env === 'ymail') {
				let urlParams = parseUrlParams(src);
				if (urlParams.url) {
					return urlParams.url;
				}
			}
		}
	}
	return src;
}

// This function adds judgment url to an image's src, it also returns the non proxied src
function addJudgment(img, judgment) {
	let src = getSrc(img);
	if (src) {
		let newSrc = addJudgmentToSrc(src, judgment);
		setSrc(img, newSrc);
	}
}

// This function adds judgment url to an image's src, it also returns the non proxied src
function addJudgmentToSrc(src, judgment) {
	var eq1String = '=1';

	var env = getEnv();
	if (env === 'ymail') {
		eq1String = eq1String.replace('=', '');
	}

	var nonSuspMark = 'trnonsuspmrk' + eq1String; // This will be added to non-suspicious images
	var suspMark = 'trsuspmrk' + eq1String; // This will be added to suspicious images

	var trIgnoreMark = 'trfcallwmrk' + eq1String; // Any previous ignored judgment should also be removed
	var trIgnoreMarkRem = 'trfcallwremmrk' + eq1String; // Any previous ignored judgment will be replaced by this

	if (src.indexOf('data:image') == 0 || src.indexOf('blob:') == 0) return src; // Don't modify if a data image

	var markToAdd = '';
	if (judgment === 'suspicious') {
		markToAdd = suspMark;
	} else if (judgment === 'non-suspicious') {
		markToAdd = nonSuspMark;
	} else if (judgment === 'allowTracking') {
		markToAdd = trIgnoreMark;
	} else {
		return src;
	}

	if (env === 'gmail' || env === 'gchat' || env === 'iframe-in-gmail' || env === 'inbox') {
		if (src.indexOf('#') > -1) {
			if (src.indexOf(markToAdd) == -1)
				src = src.replace(
					'#',
					(src.indexOf('?') == -1 || src.indexOf('?') > src.indexOf('#') ? '?' : '&') + markToAdd + '#'
				);
		} else {
			if (src.indexOf(markToAdd) == -1) {
				if (src.indexOf('?') > -1) {
					src = src.replace('?', '?' + markToAdd + '&');
				} else if (src.indexOf('")') > -1) {
					src = src.replace('")', '?' + markToAdd + '")');
				} else {
					src += '?' + markToAdd;
				}
			}
		}
	} else if (env === 'outlook' || env === 'outlook2') {
		var proxyURL = getProxyURLs()[0];
		if (src.indexOf(markToAdd) == -1) {
			if (src.indexOf(proxyURL) > -1 && src.indexOf('&url') > -1) {
				// srcUrl = parseUrlParams(src).url;
				src = src.replace('&url', '&' + markToAdd + '&url');
			} else {
				src = addTrockerMark(src, markToAdd);
			}
		}
	} else if (env === 'ymail') {
		var proxyURL = getProxyURLs()[0];
		if (src.indexOf(markToAdd) == -1 && src.indexOf(proxyURL) > -1) {
			// if (src.indexOf(proxyURL) > -1) {
			// 	var params = parseUrlParams(src);
			// 	var newUrl = addTrockerMark(params['url'], markToAdd);
			// 	var newSrc = new URL(src);
			// 	newSrc.searchParams.set('url', newUrl);
			// 	src = newSrc.href;
			// } else {
			// src = addTrockerMark(src, markToAdd);
			// }
			src += markToAdd; // Just append to the end, because ymail proxy server doesn't not allow unknown params
		}
	}

	return src;
}

function removeJudgments(img) {
	let src = getSrc(img);
	if (src) {
		let newSrc = removeJudgmentsFromSrc(src);
		setSrc(img, newSrc);
	}
}

function removeJudgmentsFromSrc(src) {
	if (src.indexOf('data:image') == 0 || src.indexOf('blob:') == 0) return src; // Don't modify if a data image
	var eq1String = '=1';

	var env = getEnv();
	if (env === 'ymail') {
		eq1String = eq1String.replace('=', '');
	}

	var nonSuspMark = 'trnonsuspmrk' + eq1String; // This will be added to non-suspicious images
	var suspMark = 'trsuspmrk' + eq1String; // This will be added to suspicious images

	var trIgnoreMark = 'trfcallwmrk' + eq1String; // Any previous judgment will be replaced by this
	var trIgnoreMarkRem = 'trfcallwremmrk' + eq1String; // Any previous ignored judgment will be replaced by this

	// Remove all previous marks
	src = src.split(nonSuspMark).join(trIgnoreMarkRem); // replace all
	src = src.split(suspMark).join(trIgnoreMarkRem); // replace all
	src = src.split(trIgnoreMark).join(trIgnoreMarkRem); // replace all
	src = src.split(trIgnoreMarkRem + '&').join(''); // replace all
	if (env === 'ymail') {
		src = src.split(trIgnoreMarkRem).join('');
	}
	return src;
}

function hasJudgments(img) {
	var eq1String = '=1';

	var env = getEnv();
	if (env === 'ymail') {
		eq1String = eq1String.replace('=', '');
	}

	var nonSuspMark = 'trnonsuspmrk' + eq1String; // This will be added to non-suspicious images
	var suspMark = 'trsuspmrk' + eq1String; // This will be added to suspicious images

	var trIgnoreMark = 'trfcallwmrk' + eq1String; // Any previous judgment will be replaced by this
	var trIgnoreMarkRem = 'trfcallwremmrk' + eq1String; // Any previous ignored judgment will be replaced by this

	var srcUrl = getSrc(img);
	if (srcUrl.indexOf('data:image') == 0 || srcUrl.indexOf('blob:') == 0) return true; // Don't modify if a data image
	if (
		srcUrl.indexOf(nonSuspMark) > -1 ||
		srcUrl.indexOf(suspMark) > -1 ||
		srcUrl.indexOf(trIgnoreMark) > -1 ||
		srcUrl.indexOf(trIgnoreMarkRem) > -1
	) {
		return true;
	} else {
		return false;
	}
}

function logEvent(txt, verbose) {
	if (verbose || (trockerOptions && trockerOptions.verbose)) {
		console.log('[Trocker] ' + txt);
	}
}

var inRefractoryPeriod = false;
var inOptionPersistancePeriod = false;
var trockerOptions = {};
var uiWhitelistCounter = 0;
var trackerStatsPrevious = {};

chrome.runtime.onMessage.addListener(handleMessages);
async function handleMessages(message, sender) {
	// Return early if this message isn't meant for the background script
	if (message.target !== 'content-script') {
		return;
	}
	// Dispatch the message to an appropriate handler.
	switch (message.type) {
		case 'loadVariable-result':
			for (const [key, value] of Object.entries(message.data)) {
				if (trockerOptions[key] != value) {
					logEvent(`Setting fetched => ${key}: ${value}`);
					trockerOptions[key] = value;
					if (key == 'debug') {
						prepareDebugHLCSS(trockerOptions.trockerEnable && trockerOptions.debug);
					}
				}
			}
			break;
		case 'saveVariable-result':
			// trockerOptions[message.data.varName] = message.data.varValue;
			break;
		case 'getTrackerLists-result':
			for (const [key, value] of Object.entries(message.data)) {
				trockerOptions[key] = value; // openTrackers, clickTrackers, clickHeuristicsConfig, webmails
				if (key === 'clickHeuristicsConfig' && typeof TrockerClickHeuristics !== 'undefined') {
					TrockerClickHeuristics.setConfig(value);
				}
			}
			break;
		default:
			console.warn(`Unexpected message type received: '${message.type}'.`);
	}
}

function checkAndDoYourDuty() {
	if (inRefractoryPeriod) return; // In order to avoid back to back function calls triggered by fake hashchange events
	try {
		if (!inOptionPersistancePeriod) {
			// It's been a while since we fetched Trocker options, let's sync again
			let response = chrome.runtime.sendMessage({
				target: 'background',
				type: 'loadVariable',
				keys: ['trockerEnable', 'exposeLinks', 'verbose', 'debug'],
			});
			response = chrome.runtime.sendMessage({
				target: 'background',
				type: 'getTrackerLists',
			});
			inOptionPersistancePeriod = true;
			window.setTimeout(() => {
				inOptionPersistancePeriod = false;
			}, 1000);
		}
		let trackerStats = countTrackers(trockerOptions);
		if (trackerStats.suspiciousUrls && trackerStats.suspiciousUrls.length > 0) {
			chrome.runtime.sendMessage({
				target: 'background',
				type: 'reportSuspiciousUrls',
				value: trackerStats.suspiciousUrls,
			});
		}
		if (trackerStats.total_count > 0 || trackerStatsPrevious.total_count) {
			chrome.runtime.sendMessage({
				target: 'background',
				type: 'reportTrackerStats',
				value: trackerStats,
			});
		}
		trackerStatsPrevious = trackerStats;
	} catch (error) {
		logEvent(
			'Lost connection to extension... The browser may have updated Trocker. Please refresh the page\n' + error,
			true
		);
	}
	inRefractoryPeriod = true;
	window.setTimeout(() => {
		inRefractoryPeriod = false;
	}, 90);
}

// Helper to get source URL from img or element with background image/attribute
function getSrc(elem) {
	if (elem.tagName === 'IMG') {
		return elem.src;
	}
	let bg = elem.style && elem.style.backgroundImage;
	if (bg && bg.indexOf('url(') > -1) {
		// Extract url from url("...") or url('...') or url(...)
		let match = bg.match(/url\(['"]?(.*?)['"]?\)/);
		if (match && match[1]) return match[1];
	}
	let bgAttr = elem.getAttribute && elem.getAttribute('background');
	if (bgAttr) return bgAttr;
	return '';
}

// Helper to set source URL to img or element with background image/attribute
function setSrc(elem, url) {
	if (elem.tagName === 'IMG') {
		elem.src = url;
		return;
	}
	let bg = elem.style && elem.style.backgroundImage;
	if (bg && bg.indexOf('url(') > -1) {
		elem.style.backgroundImage = bg.replace(/url\(['"]?.*?['"]?\)/, () => 'url("' + url + '")');
	}
	if (elem.hasAttribute && elem.hasAttribute('background') && elem.getAttribute('background')) {
		elem.setAttribute('background', url);
	}
}

function getSize(img) {
	var h =
		img.style.height || img.style.minHeight || img.style.maxHeight
			? parseInt(img.style.height || img.style.minHeight || img.style.maxHeight)
			: -1;
	// Use getAttribute check primarily since .height property doesn't exist on divs
	if (img.getAttribute('height') !== null) h = parseInt(img.getAttribute('height'));

	var w =
		img.style.width || img.style.minWidth || img.style.maxWidth
			? parseInt(img.style.width || img.style.minWidth || img.style.maxWidth)
			: -1;
	if (img.getAttribute('width') !== null) w = parseInt(img.getAttribute('width'));

	return {
		h: h,
		w: w,
	};
}

function isSusp(img) {
	var src = getSrc(img);
	if (src.indexOf('data:image') == 0 || src.indexOf('blob:') == 0) return false; // Don't declare susp if a data image
	if (!src) return false;

	const origSrc = getUnproxifiedUrl(src);
	let pathname = '';
	try {
		pathname = origSrc.replace(new URL(origSrc).origin, '');
	} catch (e) {
		pathname = origSrc;
	}
	// Patterns usually only seen in tracking images
	const susPatterns = ['/open', '=open', '/trace', '/track'];
	for (let susP of susPatterns) {
		if (pathname.indexOf(susP) > -1) return true;
	}
	return false;
}

function isTiny(img) {
	var src = getSrc(img);
	if (src.indexOf('data:image') == 0 || src.indexOf('blob:') == 0) return false; // Don't declare tiny if a data image
	if (!src) return false;

	var s = getSize(img);
	var h = s.h;
	var w = s.w;

	if ((w > -1 && h > -1 && w * h <= 3) || (w == -1 && h > -1 && h <= 3) || (w > -1 && h == -1 && w <= 3)) {
		//console.log('Img detected as tiny because w='+w+', h='+h+' ('+img.src+')');
		return true;
	} else if (img.style.display === 'none' || img.style.visibility === 'hidden') {
		return true;
	} else return false;
}

var clean_height_width = function (x) {
	if (x !== '') return parseInt(x, 10);
	return -1;
};

function unwrapClickUrl(url) {
	return typeof TrockerClickHeuristics !== 'undefined' ? TrockerClickHeuristics.unwrapUrl(url) : url;
}

function analyzeSuspiciousClicks(links, clickDomains, openTrackerHosts) {
	if (typeof TrockerClickHeuristics === 'undefined') {
		return { findings: [], links: [] };
	}
	return TrockerClickHeuristics.analyzeEmailLinks(links, {
		isKnownClickTracker: (u) => multiMatch(u, clickDomains),
		openTrackerHosts,
	});
}

function countTrackers(options) {
	if (typeof options.openTrackers === 'undefined' || typeof options.exposeLinks === 'undefined') return 0; // Wait until both tracker lists and options have loaded from background

	var openDomains = [];
	for (var i = 0; i < options.openTrackers.length; i++)
		openDomains = openDomains.concat(options.openTrackers[i].domains);

	var clickDomains = [];
	for (var i = 0; i < options.clickTrackers.length; i++)
		clickDomains = clickDomains.concat(options.clickTrackers[i].domains);

	var trackerCount = 0;
	let trackerStats = {
		open: 0,
		click: 0,
		open_allowed: 0,
		click_allowed: 0,
		total_count: 0,
		suspiciousUrls: [],
	};
	var trackerImages = [];
	var safeImages = [];
	var trackerLinks = [];
	var suspiciousLinks = [];
	var env = getEnv();
	if (env === 'gmail' || env === 'inbox' || env === 'outlook' || env === 'outlook2' || env === 'ymail') {
		// Special Gmail, Inbox and Outlook handling
		//var nonSuspMark = "trnonsuspmrk=1"; // This will be added to non-suspicious images
		//var suspMark = "trsuspmrk=1"; // This will be added to suspicious images
		var proxyURLs = getProxyURLs();
		var proxifesImages = proxyURLs.length > 0;
		var webmailInfo = getWebmailUrls(options.webmails);

		if (trockerOptions.debug && uiWhitelistCounter % 20 == 0) {
			// To handle the case UI's recycling divs
			Array.from(document.querySelectorAll('[trecont]')).forEach((e) => e.removeAttribute('trecont'));
			Array.from(document.querySelectorAll('[treui]')).forEach((e) => e.removeAttribute('treui'));
		}

		var emails = getOpenEmails();
		//console.log('At '+env+'; '+emails.length+' emails are open...');
		for (var ei = 0; ei < emails.length; ei++) {
			var email = emails[ei];
			var logPrefix = 'Open email ' + (ei + 1) + ' of ' + emails.length + ': ';
			var newFindings = false;
			var openTrackersProcessed = false;
			var clickTrackersProcessed = false;
			var imagesProcessed = false;
			var trAllowTracking = false;
			if (email.getAttribute('trotrckrs') !== null) {
				// Already processed open trackers
				openTrackersProcessed = true;
			}
			if (email.getAttribute('trimgs') !== null) {
				// Images available in email when processed open trackers
				imagesProcessed = email.getAttribute('trimgs');
				if (imagesProcessed !== false) {
					imagesProcessed = parseInt(imagesProcessed);
				}
			}
			if (email.getAttribute('trctrckrs') !== null) {
				// Already processed click trackers
				clickTrackersProcessed = true;
			}
			if (email.getAttribute('trAllowTracking') !== null) {
				// User has allowed tracking for this email, and this time
				trAllowTracking = true;
			}
			if (email.getAttribute('truiimgs') !== null) {
				// UI images available in email when processed open trackers
				uiImagesProcessed = email.getAttribute('truiimgs');
				if (uiImagesProcessed !== false) {
					uiImagesProcessed = parseInt(uiImagesProcessed);
				}
			}

			if (trockerOptions.debug) {
				email.addUIDebugClasses(ei);
			}

			var images = email.getImages();
			var ui_images = email.getUIImages(); // UI images that need to be whitelisted for each email

			var mailTrackers = 0;
			var thisEmailTrackerImages = [];
			var thisEmailSafeImages = [];
			var thisEmailTrackerLinks = [];

			// Open Trackers
			var openTrackerURLs = [];
			var emailOpenTrackerHosts = new Set();
			if (openTrackersProcessed && images.length == imagesProcessed && ui_images.length == uiImagesProcessed) {
				mailTrackers += parseInt(email.getAttribute('trotrckrs'));
				// Double check that the images still have the judgment (in case the webmail has changes the src again, this happens in Gmail for unread messages)
				var checkInd = Math.floor(Math.random() * images.length); // Check one of the images by random to confirm that judgment has not been removed by the main app
				if (images.length > 0 && !hasJudgments(images[checkInd])) {
					email.setAttribute('trimgs', 0); // To force reevaluation of images
					logEvent(logPrefix + 'Images will be reevaluated for this email!', true);
				}
				var checkInd = Math.floor(Math.random() * ui_images.length); // Check one of the ui images by random to confirm that judgment has not been removed by the main app
				if (ui_images.length > 0 && !hasJudgments(ui_images[checkInd])) {
					email.setAttribute('truiimgs', 0); // To force reevaluation of images
					logEvent(logPrefix + 'Images will be reevaluated for this email!', true);
				}
			} else {
				// Process Open Trackers
				logEvent(logPrefix + '=> Evaluating images!', true);
				var mailOpenTrackers = 0;
				var imagesSrcs = [];
				for (var j = 0; j < images.length; j++) imagesSrcs[j] = getSrc(images[j]); // Store src for all images
				var isKnownTracker = false;
				for (var i = 0; i < images.length; i++) {
					// Loop over all images in the email
					var img = images[i];
					var imgSrc = getSrc(img);
					// Count repetitions of image URL among images in email -> good for distinguishing design 1x1 images from tracking images
					var reps = 0;
					for (var j = 0; j < imagesSrcs.length; j++) if (imagesSrcs[j] == imgSrc) reps++;

					isProxified = false;
					for (const proxyURL of proxyURLs) {
						if (proxyURL != '' && imgSrc.indexOf(proxyURL) > -1) {
							// Check if it is proxified
							isProxified = true;
							break;
						}
					}
					img.setAttribute('trproxified', isProxified ? '1' : '0');

					isKnownTracker = multiMatch(imgSrc, openDomains); // Check if it is a known tracker
					isWhitelistedURL =
						webmailInfo.whiteList.length &&
						multiMatch(imgSrc, webmailInfo.whiteList) &&
						!multiMatch(imgSrc, webmailInfo.whiteListExcept); // Check if it is whitelisted url

					//console.log('Trocker: Image '+img.src+' has '+reps+ 'reps!'+(isKnownTracker?' is known':' is NOT known')+' - '+(isTiny(img)?' is tiny!':' is NOT tiny.')+' - w:'+getSize(img).w+' - h:'+getSize(img).h);

					removeJudgments(img); // Remove any previous judgment
					const imgIsTiny = isTiny(img);
					const imgIsSusp = isSusp(img);
					if (
						isKnownTracker ||
						((!proxifesImages || isProxified) &&
							(imgIsTiny || imgIsSusp) &&
							reps < 5 &&
							!isWhitelistedURL)
					) {
						const unproxifiedOpenUrl = getUnproxifiedUrl(imgSrc);
						try {
							const openHost = new URL(unproxifiedOpenUrl).hostname.toLowerCase();
							if (openHost) emailOpenTrackerHosts.add(openHost);
						} catch (e) {}

						if (trAllowTracking) {
							addJudgment(img, 'allowTracking');
						} else {
							if (!isKnownTracker) {
								// If an unknown tracker
								img.setAttribute('trknown', '0');
								const openReason =
									imgIsTiny && imgIsSusp
										? 'tiny+susp-path'
										: imgIsTiny
											? 'tiny-image'
											: 'susp-path';
								trackerStats.suspiciousUrls.push({
									url: unproxifiedOpenUrl,
									type: 'open',
									reason: openReason,
								});
							}
							openTrackerURLs.push(imgSrc);
							addJudgment(img, 'suspicious');
							//openTrackerURLs.push(img.src.split("#")[1]);
							//if (img.src.indexOf(suspMark) == -1) img.src = img.src.replace('#', (((img.src.indexOf('?')==-1) || (img.src.indexOf('?') > img.src.indexOf('#')))?'?':'&')+suspMark+'#');
						}
						thisEmailTrackerImages.push(img);
						mailOpenTrackers++;
					} else {
						// Mark non-tracking images
						addJudgment(img, 'non-suspicious');
						//if (img.src.indexOf(nonSuspMark) == -1) img.src = img.src.replace('#', (((img.src.indexOf('?')==-1) || (img.src.indexOf('?') > img.src.indexOf('#')))?'?':'&')+nonSuspMark+'#');
						thisEmailSafeImages.push(img);
					}
				}
				if (
					images.length ||
					imagesProcessed === false ||
					images.length != imagesProcessed ||
					(env === 'gmail' && email.imagesAreShown())
				) {
					// If <Images are displayed>, save this. Otherwise don't save so that we process images later
					email.setAttribute('trotrckrs', mailOpenTrackers);
					email.setAttribute('trimgs', images.length);
					clickTrackersProcessed = false; // Redo click tracker analysis
					newFindings = true;
				}
				mailTrackers += mailOpenTrackers;
				trackerStats.open += mailOpenTrackers;
				if (trAllowTracking || !email.proxifesImages) {
					trackerStats.open_allowed += mailOpenTrackers;
				}
				// Whitelist any UI images for this email (attachement image, etc)
				for (var i = 0; i < ui_images.length; i++) {
					// Loop over all images in the email
					var img = ui_images[i];
					removeJudgments(img); // Remove any previous judgment
					addJudgment(img, 'non-suspicious');
				}
				email.setAttribute('truiimgs', ui_images.length);
			}

			// Link Trackers
			var clickTrackerURLs = [];
			var links = email.getLinks();
			var linksProcessed = email.getAttribute('trlinks');
			if (clickTrackersProcessed && linksProcessed !== null && parseInt(linksProcessed) === links.length) {
				mailTrackers += parseInt(email.getAttribute('trctrckrs'));
			} else {
				var mailClickTrackers = 0;
				for (var i = 0; i < links.length; i++) {
					var link = links[i];
					const unwrappedHref = unwrapClickUrl(link.href);
					if (multiMatch(link.href, clickDomains) || multiMatch(unwrappedHref, clickDomains)) {
						thisEmailTrackerLinks.push(link);
						mailClickTrackers++;
						clickTrackerURLs.push(link.href);
					}
				}
				const heuristicClicks = analyzeSuspiciousClicks(links, clickDomains, emailOpenTrackerHosts);
				if (heuristicClicks.findings.length > 0) {
					trackerStats.suspiciousUrls.push(...heuristicClicks.findings);
					logEvent(
						logPrefix + heuristicClicks.findings.length + ' suspicious (heuristic) click link(s) logged',
						false
					);
				}
				if (heuristicClicks.links.length > 0) {
					suspiciousLinks = suspiciousLinks.concat(heuristicClicks.links);
				}
				email.setAttribute('trctrckrs', mailClickTrackers);
				email.setAttribute('trlinks', links.length);
				mailTrackers += mailClickTrackers;
				trackerStats.click += mailClickTrackers;
				newFindings = true;
			}

			trackedSign = email.getTrockerSign(mailTrackers > 0 || trAllowTracking);
			if ((mailTrackers > 0 || trAllowTracking) && newFindings) {
				// If email has trackers in it
				if (trackedSign !== null) {
					trackedSign.title = '';
					if (trAllowTracking) {
						trackedSign.title +=
							' Tracking Images: were permitted to work in this email per user request!   ';
						trackedSign = setTrackedSignImage(trackedSign, false);
					} else {
						if (openTrackerURLs.length > 0) {
							if (!email.proxifesImages) {
								trackedSign.title +=
									'Trackers may not be blocked because this webmail does not proxy images!     ';
							}
							trackedSign.title +=
								openTrackerURLs.length +
								' Tracking Images (click if you want to allow them to load this time): ';
							var maxItemsToShow = 5;
							for (var i = 0; i < openTrackerURLs.length; i++) {
								if (i >= maxItemsToShow) {
									trackedSign.title += ', ...   ';
									break;
								} else trackedSign.title += '(' + (i + 1) + ') ' + openTrackerURLs[i] + '   ';
							}
						}
					}
					if (clickTrackerURLs.length > 0) {
						trackedSign.title += clickTrackerURLs.length + ' Tracking Links: ';
						var maxItemsToShow = 5;
						for (var i = 0; i < clickTrackerURLs.length; i++) {
							if (i >= maxItemsToShow) {
								trackedSign.title += ', ...   ';
								break;
							} else trackedSign.title += '(' + (i + 1) + ') ' + clickTrackerURLs[i] + '   ';
						}
					}
					trackedSign.onclick = (event) => {
						event.stopPropagation();
						// Find parent email
						var emails = getOpenEmails();
						for (var ei = 0; ei < emails.length; ei++) {
							var email = emails[ei];
							if (email.mainDOMElem.contains(event.srcElement)) {
								// is the parent email
								if (email.getAttribute('trAllowTracking') === null) {
									email.setAttribute('trAllowTracking', true);
									email.removeAttribute('trotrckrs'); // To analyze images again
									logEvent(logPrefix + 'Trackers will be allowed for this email!', true);
								} else {
									email.removeAttribute('trAllowTracking');
									email.removeAttribute('trotrckrs'); // To analyze images again
									logEvent(logPrefix + 'Trackers will be blocked for this email!', true);
								}
								break;
							}
						}
					};
				}
			}
			if (thisEmailTrackerLinks.length)
				logEvent(logPrefix + thisEmailTrackerLinks.length + ' tracked link(s) were found', true);
			if (thisEmailTrackerImages.length)
				logEvent(
					logPrefix + thisEmailTrackerImages.length + ' suspicious image(s) were found and blocked',
					true
				);
			if (thisEmailSafeImages.length)
				logEvent(logPrefix + thisEmailSafeImages.length + ' safe-looking image(s) were found', true);

			trackerCount += mailTrackers;
			trackerLinks = trackerLinks.concat(thisEmailTrackerLinks);
			trackerImages = trackerImages.concat(thisEmailTrackerImages);
			safeImages = safeImages.concat(thisEmailSafeImages);
		}

		// Deal with compose windows
		var emails = getDraftEmails(); // Compose windows (reply, forward, new message)
		//console.log('At '+env+'; '+emails.length+' drafts are open...');
		var suspCount = 0;
		for (var ei = 0; ei < emails.length; ei++) {
			var email = emails[ei];
			var logPrefix = 'Draft email ' + (ei + 1) + ' of ' + emails.length + ': ';

			var openTrackersProcessed = false;
			var imagesProcessed = false;
			if (email.getAttribute('trotrckrs') !== null) {
				openTrackersProcessed = true;
			} // Already processed open trackers
			if (email.getAttribute('trimgs') !== null) {
				imagesProcessed = email.getAttribute('trimgs');
			} // Images available in email when processed open trackers
			if (email.getAttribute('truiimgs') !== null) {
				// UI images available in email when processed open trackers
				uiImagesProcessed = email.getAttribute('truiimgs');
				if (uiImagesProcessed !== false) {
					uiImagesProcessed = parseInt(uiImagesProcessed);
				}
			}

			if (trockerOptions.debug) {
				email.addUIDebugClasses(ei);
			}

			var images = email.getImages();
			var ui_images = email.getUIImages(); // UI images that need to be whitelisted for each email

			var thisEmailTrackerImages = [];
			var thisEmailSafeImages = [];

			if (openTrackersProcessed && images.length == imagesProcessed && ui_images.length == uiImagesProcessed) {
				mailOpenTrackers += parseInt(email.getAttribute('trotrckrs'));
				// Double check that the images still have the judgment (in case the webmail has changes the src again, this happens in Gmail for unread messages)
				var checkInd = Math.floor(Math.random() * images.length); // Check one of the images by random to confirm that judgment has not been removed by the main app
				if (images.length > 0 && !hasJudgments(images[checkInd])) {
					email.setAttribute('trimgs', 0); // To force reevaluation of images
					logEvent(logPrefix + 'Images will be reevaluated for this draft email!', true);
				}
				var checkInd = Math.floor(Math.random() * ui_images.length); // Check one of the ui images by random to confirm that judgment has not been removed by the main app
				if (ui_images.length > 0 && !hasJudgments(ui_images[checkInd])) {
					email.setAttribute('truiimgs', 0); // To force reevaluation of images
					logEvent(logPrefix + 'Images will be reevaluated for this draft email!', true);
				}
			} else {
				var mailOpenTrackers = 0;
				// Only Mark the no suspicious images and leave the suspicious one unmarked so that we don't expose them in compose window
				for (var i = 0; i < images.length; i++) {
					// Loop over all images in the email
					var img = images[i];
					var imgSrc = getSrc(img);
					// Check if it is a known tracker
					if (multiMatch(imgSrc, openDomains)) isKnownTracker = true;
					else isKnownTracker = false;

					removeJudgments(img); // Remove any previous judgment
					if (isKnownTracker || isTiny(img) || isSusp(img)) {
						addJudgment(img, 'suspicious');
						mailOpenTrackers += 1;
						thisEmailTrackerImages.push(img);
					} else {
						// Mark non-tracking images
						addJudgment(img, 'non-suspicious');
						//if (img.src.indexOf(nonSuspMark) == -1) img.src = img.src.replace('#', (((img.src.indexOf('?')==-1) || (img.src.indexOf('?') > img.src.indexOf('#')))?'?':'&')+nonSuspMark+'#');
						thisEmailSafeImages.push(img);
					}
				}
				if (images.length) {
					// save this
					email.setAttribute('trotrckrs', mailOpenTrackers);
					email.setAttribute('trimgs', images.length);
				}
				suspCount += mailOpenTrackers;
				trackerStats.open += mailOpenTrackers;
				// Whitelist any UI images for this email (attachement image, etc)
				for (var i = 0; i < ui_images.length; i++) {
					// Loop over all images in the email
					var img = ui_images[i];
					removeJudgments(img); // Remove any previous judgment
					addJudgment(img, 'non-suspicious');
				}
				email.setAttribute('truiimgs', ui_images.length);
			}
			if (thisEmailTrackerImages.length)
				logEvent(
					logPrefix + thisEmailTrackerImages.length + ' suspicious image(s) were found and blocked',
					true
				);
			if (thisEmailSafeImages.length)
				logEvent(logPrefix + thisEmailSafeImages.length + ' safe-looking image(s) were found', true);

			trackerCount += mailOpenTrackers;
		}
		if (suspCount) logEvent(suspCount + ' suspicious images were found in the compose windows', false);

		// No longer needed because we are now only blocking proxied images, and UI elements should not be proxied
		// Correction: actually, some UI elements, for example the side bar third party tool icons in gmail do run through the proxy url
		// Whitelist UI elements that are blocked by default and are not separable via address
		// This does not need to repeat with the same period as the rest
		uiWhitelistCounter += 1;
		if (uiWhitelistCounter % 5 == 0) {
			var elems = getUIWhitelistElems();
			for (var ei = 0; ei < elems.length; ei++) {
				var elem = elems[ei];
				if (trockerOptions.debug) {
					addAttributeIfMissing(elem, 'treui', ei);
				}
				var images = elem.querySelectorAll('img');
				for (var i = 0; i < images.length; i++) {
					// Loop over all images in the ui segment
					var img = images[i];
					// removeJudgments(img); // Remove any previous judgment
					addJudgment(img, 'non-suspicious');
				}
				var bgDivs = elem.querySelectorAll('.bse-bvF-JX-Jw, .aT5-aOt-I-JX-Jw');
				for (var i = 0; i < bgDivs.length; i++) {
					// Loop over all divs with bg images in the ui segment
					var dv = bgDivs[i];
					if (dv.style.backgroundImage != '') {
						dv.style.backgroundImage = addJudgmentToSrc(dv.style.backgroundImage, 'non-suspicious');
					}
				}
			}
		}
		// } else if (env === 'gchat' || env === 'iframe-in-gmail') {
		// 	var proxyURLs = getProxyURLs();
		// 	var proxifesImages = (proxyURLs.length > 0);

		// 	// document.body.setAttribute("trimgs", document.images.length);
		// 	// Find all images with the gmail proxy
		// 	var logPrefix = 'within the iframe';
		// 	var images = document.getElementsByTagName('img');
		// 	document.body.setAttribute("trimgs", images.length);
		// 	let imageSrcs = Array.from(images).map(e => e.src).join(' ');
		// 	// if (imageSrcs !== imageSrcsBU) {
		// 		for (var i = 0; i < images.length; i++) {
		// 			var img = images[i];
		// 			if (multiMatch(img.src, proxyURLs) &&
		// 					(!hasJudgments(img) || img.classList.contains('HQLhSc'))
		// 				) {
		// 				removeJudgments(img); // Remove any previous judgment
		// 				addJudgment(img, 'non-suspicious');
		// 				img.style.addremove('HQLhSc'); // Remove display: None; class
		// 				img.setAttribute("trjudged", "true");
		// 			}
		// 		}
		// 		imageSrcsBU = imageSrcs;
		// 	// }
	} else {
		// The general case
		var logPrefix = 'Across the webpage';
		// Open Trackers
		var images = queryImages(document);
		let imageSrcs = Array.from(images)
			.map((e) => getSrc(e))
			.join(' ');
		if (imageSrcs !== imageSrcsBU) {
			for (var i = 0; i < images.length; i++) {
				var img = images[i];
				var imgSrc = getSrc(img);
				if (!imgSrc) continue;

				// Check if it is a known tracker
				if (multiMatch(imgSrc, openDomains)) isKnownTracker = true;
				else isKnownTracker = false;

				if (isKnownTracker) {
					trackerCount++;
					trackerStats.open++;
					trackerImages.push(img);
				} else {
					removeJudgments(img); // Remove any previous judgment
					addJudgment(img, 'non-suspicious');
				}
			}
			imageSrcsBU = imageSrcs;
			trackerImageCntBU = trackerImages.length;
		} else {
			trackerCount += trackerImageCntBU;
		}

		// Link Trackers
		var links = document.getElementsByTagName('a');
		let linkUrls = Array.from(links)
			.map((e) => e.href)
			.join(' ');
		if (linkUrls !== linkUrlsBU) {
			for (var i = 0; i < links.length; i++) {
				var link = links[i];
				const unwrappedHref = unwrapClickUrl(link.href);
				if (multiMatch(link.href, clickDomains) || multiMatch(unwrappedHref, clickDomains)) {
					trackerCount++;
					trackerStats.click++;
					trackerLinks.push(link);
				}
			}
			const heuristicClicks = analyzeSuspiciousClicks(links, clickDomains, new Set());
			if (heuristicClicks.findings.length > 0) {
				trackerStats.suspiciousUrls.push(...heuristicClicks.findings);
			}
			if (heuristicClicks.links.length > 0) {
				suspiciousLinks = suspiciousLinks.concat(heuristicClicks.links);
			}
			linkUrlsBU = linkUrls;
			trackLinkCntBU = trackerLinks.length;
		} else {
			trackerCount += trackLinkCntBU;
		}

		if (trackerLinks.length)
			logEvent(logPrefix + ' => ' + trackerLinks.length + ' tracked link(s) were found', true);
		if (trackerImages.length)
			logEvent(logPrefix + ' => ' + trackerImages.length + ' suspicious image(s) were found and blocked', true);
		if (safeImages.length)
			logEvent(logPrefix + ' => ' + safeImages.length + ' safe-looking image(s) were found', true);
	}

	var gmailUI = getGmailUI();

	if (options.exposeLinks && gmailUI !== 'print') {
		prepareCSSRules();

		// Expose Open Trackers
		for (var i = 0; i < trackerImages.length; i++) {
			var img = trackerImages[i];
			if (img.tagName !== 'IMG') continue; // Only wrap <img> elements; wrapping table cells/containers breaks layout
			// Expose image (wrap the link in a specific span element. Because pseudo elems can't be used with the images themselves.)
			var parent = img.parentNode;
			if (
				parent.className != 'trexpsd' &&
				parent.className != 'trexpsds' &&
				parent.className != 'trexpsdr' &&
				parent.getAttribute('title') != 'trexpsdspnelm'
			) {
				var span = document.createElement('span');
				span.setAttribute('style', 'border:0px;width:0px;min-height:0px;margin:0 5px;');
				span.setAttribute('width', '0');
				span.setAttribute('height', '0');
				span.setAttribute('title', 'trexpsdspnelm'); // We add this because gmail changes classes but looks like it doesn't change titles
				span.setAttribute('class', 'trexpsd');
				if (img.getAttribute('trproxified') === '0')
					span.setAttribute('class', 'trexpsdr'); // If unproxified tracker (can't be blocked in Manifest V3)
				else if (img.getAttribute('trknown') === '0') span.setAttribute('class', 'trexpsds'); // If unknown tracker
				wrap(span, img);
			} else if (parent.getAttribute('title') == 'trexpsdspnelm') {
				// If already wrapped in an exposer
				parent.setAttribute('class', 'trexpsd');
				if (img.getAttribute('trproxified') === '0')
					parent.setAttribute('class', 'trexpsdr'); // If unproxified tracker (can't be blocked in Manifest V3)
				else if (img.getAttribute('trknown') === '0') parent.setAttribute('class', 'trexpsds'); // If unknown tracker
			}
		}

		// Expose Click Trackers
		for (var i = 0; i < trackerLinks.length; i++) {
			var link = trackerLinks[i];
			// Expose the link
			link.classList.add('trexpsdl');
		}
		for (var i = 0; i < suspiciousLinks.length; i++) {
			var item = suspiciousLinks[i];
			// Highlight heuristically detected click trackers with cursor only (no redirect interception)
			item.link.classList.add('trexpsdls');
			item.link.setAttribute('data-trsusp-reason', item.reason);
		}

		// Make sure safe images are not exposed
		for (var i = 0; i < safeImages.length; i++) {
			var img = safeImages[i];
			var parent = img.parentNode;
			if (parent && parent.getAttribute && parent.getAttribute('title') == 'trexpsdspnelm') {
				// If wrapped in an exposer based on obsolete judgement
				unwrap(parent);
			}
		}
	}

	// Remove Empty Exposers
	var elems = document.querySelectorAll('span[title="trexpsdspnelm"] :not(img)'); // Unwanted children in exposer spans
	for (var i = 0; i < elems.length; i++) elems[i].parentNode.removeChild(elems[i]);
	var elems = document.querySelectorAll('span[title="trexpsdspnelm"]:empty'); // Empty exposers
	for (var i = 0; i < elems.length; i++) elems[i].parentNode.removeChild(elems[i]);

	trackerStats.total_count = trackerCount;
	return trackerStats;
}

window.addEventListener(
	'hashchange',
	function () {
		//alert('hash changed!');
		//checkAndDoYourDuty();
		window.setTimeout(checkAndDoYourDuty, 20); // To respond a little faster after images are loaded
	},
	false
);

checkAndDoYourDuty();

var env = getEnv();
if (env === 'gmail' || env === 'inbox' || env === 'outlook' || env === 'outlook2' || env === 'ymail') {
	window.setInterval(checkAndDoYourDuty, 500);
} else {
	window.setInterval(checkAndDoYourDuty, 1000);
}
console.log('[Trocker] version: ' + chrome.runtime.getManifest().version);
logEvent('Env="' + env + '", host: ' + document.location.host, true);
