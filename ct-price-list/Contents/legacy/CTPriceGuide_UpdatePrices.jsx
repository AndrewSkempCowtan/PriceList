var ok = confirm('This script can take several minutes to complete.\nProceed now?')
if (ok) {
    main();
}

function main() {
    var doc = app.activeDocument;
    // Make certain that user interaction (display of dialogs, etc.) is turned on.
    app.scriptPreferences.userInteractionLevel = UserInteractionLevels.interactWithAll;

    with (doc.viewPreferences)
    // save current measurement units
    {
        var ph1 = horizontalMeasurementUnits;
        var pv1 = verticalMeasurementUnits;
        // set measurement units:
        horizontalMeasurementUnits = MeasurementUnits.points;
        verticalMeasurementUnits = MeasurementUnits.points;
    };

    //var file = File("~/Cowtan Sync/pricelist.txt");
    //if (!file.exists) {
    //    var file = File("///Public/All Brands/Price Guides/data/pricelist.txt");
    //};
    //if (!file.exists) {
    // Choose the file from a dialog
    var file = File.openDialog("Select Data File");
    //}


    if (file != null) {
        //DATA MANIPULATION=============================================
        // create an array of all the lines from the text loaded, each line as an array entry
        file.open("r");
        var dataByLine = [];
        dataByLine = file.read().split(/\r\n|\n\r|\r|\n/);
        file.close();
        
        // create an array of the heading information
        var dataHeader = [];
        dataHeader = dataByLine[0].split('|');

        // search header for "" and return array position
        var searchBrand = "Pattern";
        var SKUPos = -1;
        for (i = 0; i < dataHeader.length && SKUPos < 0; i++) {
            if (searchBrand == dataHeader[i]) {
                var SKUPos = [i];
                break;
            };
        };

        // search header for "" and return array position
        var searchBrand = "SELLPRICE";
        var PricePos = -1;
        for (i = 0; i < dataHeader.length && PricePos < 0; i++) {
            if (searchBrand == dataHeader[i]) {
                var PricePos = [i];
                break;
            };
        };
        if (PricePos == -1) {
            // search header for "" and return array position
            var searchBrand = "CADSELL";
            var PricePos = -1;
            for (i = 0; i < dataHeader.length && PricePos < 0; i++) {
                if (searchBrand == dataHeader[i]) {
                    var PricePos = [i];
                    break;
                };
            };
        }

        var allTables = app.activeDocument.stories.everyItem().tables.everyItem().getElements();
        for (var i = 0; i < allTables.length; i++) {
            for (var j = 0; j < allTables[i].cells.length; j++) {
                if (allTables[i].cells[j].label.search(/cell2$/) > -1) {
                    var lookupSKU = allTables[i].cells[j].label.substr(0, allTables[i].cells[j].label.search(/cell2/));
                    var tracker = false;
                    for (var k = 1; k < dataByLine.length; k++) {
                        var thisLine = dataByLine[k].split('|');
                        var thisSKU = thisLine[SKUPos];
                        var thisPrice = thisLine[PricePos].toString();
                        if (thisSKU.replace(/ +$/, '') == lookupSKU.replace(/ +$/, '')) {
                            allTables[i].cells[j].contents = thisPrice;
                            tracker = true;
                            break;
                        }
                    }
                    if (!tracker) {
                        allTables[i].cells[j].contents = 'NA';
                    }
                }
            }
        }
        // use GREP        
        /*app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = '\\$?0';
        app.findGrepPreferences.appliedParagraphStyle = doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Price');
        app.changeGrepPreferences.changeTo = 'XXXXX';
        doc.changeGrep();*/
        var scriptFile = File(File($.fileName).parent.parent.fullName.toString() + '/Complete.jsx');
        if (scriptFile.exists) {
            $.evalFile(scriptFile);
        } else {
            alert("Done!");
        }
    } else {
        alert("Locate the data file and try again.")
    }
    // restore original measurement units
    with (doc.viewPreferences) {
        horizontalMeasurementUnits = ph1;
        verticalMeasurementUnits = pv1;
    };
}
