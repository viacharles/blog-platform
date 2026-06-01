import { Observable, Subject } from 'rxjs';

export class OverlayRef<TResult = unknown> {
  private readonly afterClosedSubject = new Subject<TResult | undefined>();
  readonly afterClosed$: Observable<TResult | undefined> = this.afterClosedSubject.asObservable();

  constructor(private readonly closeHandler: (result?: TResult) => void) {}

  close(result?: TResult) {
    this.closeHandler(result);
  }

  complete(result?: TResult) {
    this.afterClosedSubject.next(result);
    this.afterClosedSubject.complete();
  }
}

