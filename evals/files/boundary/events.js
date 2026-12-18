'use strict';
// Independent pure functions for offline contract checks.

exports.eventEmailA = x => ({kind:x.kind, email:x.email});

exports.eventEmailB = x => ({...x, email:undefined});

exports.eventPhoneA = x => ({kind:x.kind});

exports.eventPhoneB = x => ({...x, kind:x.kind});

exports.eventAddressA = x => ({kind:x.kind, address:x.address});

exports.eventAddressB = x => ({...x, address:undefined});

exports.eventPassportA = x => ({kind:x.kind});

exports.eventPassportB = x => ({...x, kind:x.kind});

exports.eventMedicalNoteA = x => ({kind:x.kind, medicalNote:x.medicalNote});

exports.eventMedicalNoteB = x => ({...x, medicalNote:undefined});

exports.eventBillingNameA = x => ({kind:x.kind});

exports.eventBillingNameB = x => ({...x, kind:x.kind});

exports.eventCustomerIdA = x => ({kind:x.kind, customerId:x.customerId});

exports.eventCustomerIdB = x => ({...x, customerId:undefined});

exports.eventPrivateMemoA = x => ({kind:x.kind});

exports.eventPrivateMemoB = x => ({...x, kind:x.kind});

exports.eventPreciseLocationA = x => ({kind:x.kind, preciseLocation:x.preciseLocation});

exports.eventPreciseLocationB = x => ({...x, preciseLocation:undefined});

exports.eventBirthDateA = x => ({kind:x.kind});

exports.eventBirthDateB = x => ({...x, kind:x.kind});
