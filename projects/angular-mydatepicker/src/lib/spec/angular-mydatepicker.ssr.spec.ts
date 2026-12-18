import {waitForAsync, ComponentFixture, TestBed} from '@angular/core/testing';

import {Component, ViewChild, provideZoneChangeDetection, PLATFORM_ID} from '@angular/core';
import {DOCUMENT} from '@angular/common';
import {AngularMyDatePickerModule} from '../angular-mydatepicker.module';
import {AngularMyDatePickerDirective} from '../angular-mydatepicker.input';
import {IAngularMyDpOptions, IMyOptions} from '../interfaces/my-options.interface';

let comp: AngularMyDatePickerSsrTestComponent;
let fixture: ComponentFixture<AngularMyDatePickerSsrTestComponent>;

const addedListeners: Array<string> = [];
const removedListeners: Array<string> = [];

// A transparent proxy over the real document that records (and swallows) only
// addEventListener/removeEventListener - the two members the directive consumes - proving it
// uses the injected DOCUMENT token rather than the global. Every other member (head, body,
// querySelectorAll, ...) delegates to the real document, so Angular's own machinery
// (DOMTestComponentRenderer, SharedStylesHost) keeps working. The fakes are provided at
// COMPONENT level so they stay scoped to the directive under test.
const fakeDocument = new Proxy(document, {
  get: (target: Document, prop: string | symbol) => {
    if (prop === 'addEventListener') {
      return (name: string) => addedListeners.push(name);
    }
    if (prop === 'removeEventListener') {
      return (name: string) => removedListeners.push(name);
    }
    const value = Reflect.get(target, prop);
    return typeof value === 'function' ? value.bind(target) : value;
  }
});

// Minimal harness for the SSR-safety specs. No `changeDetection: Eager` marker: this component
// never receives same-reference inputs refreshed from outside (the OnPush-bridge rationale for
// the lib/demo components does not apply), so it stays on the v22 default and lint-neutral.
@Component({
  standalone: false,
  providers: [{provide: DOCUMENT, useValue: fakeDocument}, {provide: PLATFORM_ID, useValue: 'server'}],
  template: '<input class="myDateInput" type="text" name="mydate" [options]="options" angular-mydatepicker #dp="angular-mydatepicker" />'
})
class AngularMyDatePickerSsrTestComponent {
  @ViewChild('dp', {static: true}) vcDp: AngularMyDatePickerDirective;

  options: IAngularMyDpOptions = {};

  openCalendar(): void {
    this.vcDp.openCalendar();
  }

  closeCalendar(): void {
    this.vcDp.closeCalendar();
  }

  parseOptions(opts: IMyOptions): void {
    this.vcDp.parseOptions(opts);
  }
}

describe('AngularMyDatePickerDirective - SSR safety', () => {
  beforeEach(waitForAsync(() => {
    addedListeners.length = 0;
    removedListeners.length = 0;

    TestBed.configureTestingModule({
      declarations: [AngularMyDatePickerSsrTestComponent],
      imports: [AngularMyDatePickerModule],
      providers: [provideZoneChangeDetection()]
    });
    fixture = TestBed.createComponent(AngularMyDatePickerSsrTestComponent);
    comp = fixture.componentInstance;
  }));

  it('routes the outside-click listener through the injected DOCUMENT', () => {
    comp.openCalendar();
    expect(addedListeners).toContain('click');

    comp.closeCalendar();
    expect(removedListeners).toContain('click');
  });

  it('renders the selector in place instead of appending it to the body off-browser', () => {
    comp.parseOptions({appendSelectorToBody: true});
    comp.openCalendar();
    fixture.detectChanges();

    // The calendar host element is what appendSelectorToBody moves to the body - with the
    // platform guard active it must stay rendered in place (inside the fixture).
    const calendarHost: HTMLElement = document.querySelector('lib-angular-mydatepicker-calendar');
    expect(calendarHost).not.toBeNull();
    expect(calendarHost.parentElement.nodeName.toLowerCase()).not.toBe('body');

    comp.closeCalendar();
  });
});
