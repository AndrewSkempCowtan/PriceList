main();

function main() {
    var test = false; // test switch
    //var test = true; // test switch
    if (app.selection[0] != null) { // blinking cursor must be in a text box for script to work
        if (app.selection[0].parentTextFrames[0].name.search('!#!') < 0) { // if text box not labeled ask for options
            var dialogData = dialog();
            if (dialogData.length > 0) {
                priceGuide(dialogData[0], dialogData[1], dialogData[2], test);
            }
        } else { // if text box labeled, skip dialog
            var selectedBrand = app.selection[0].parentTextFrames[0].name.replace('!#!', '').replace(/\-.+$/, '');
            var selectedType = app.selection[0].parentTextFrames[0].name.replace('!#!', '').replace(/^.+\-/, '');
            priceGuide(0, selectedBrand, selectedType, test); // country of origin enabled
        }
    }
}

function priceGuide(PGSwitch, selectedBrand, selectedType, test) {
    var doc = app.activeDocument;
    // Make certain that user interaction (display of dialogs, etc.) is turned on.
    app.scriptPreferences.userInteractionLevel = UserInteractionLevels.interactWithAll;

    with (doc.viewPreferences)
    // save current measurement units
    {
        var ph = horizontalMeasurementUnits;
        var pv = verticalMeasurementUnits;
        // set measurement units:
        horizontalMeasurementUnits = MeasurementUnits.points;
        verticalMeasurementUnits = MeasurementUnits.points;
    };

    // Hard code path to data file. If not found ask for it.
    var file = File("~/Cowtan Sync/pricelist.txt");
    if (!file.exists) {
        var file = File("///Public/All Brands/Price Guides/data/pricelist.txt");
    };
    if (!file.exists) {
        // Choose the file from a dialog
        var file = File.openDialog("Select Data File");
    }


    // Hard code path to Sunbrella Logo InDesign file. If not found ask for it.
    var sunbrellaLogoFile = File("~/Desktop/InDesign_Assets/Sunbrella.indd");
    if (!sunbrellaLogoFile.exists) {
        var sunbrellaLogoFile = File("///Public/All Brands/Price Guides/logos/Sunbrella.indd");
    };
    if (!sunbrellaLogoFile.exists) {
        // Choose the file from a dialog
        var sunbrellaLogoFile = File.openDialog("Select Sunbrella Logo InDesign File");
    }
    if (sunbrellaLogoFile == null) {
        alert('Find Sunbrella InDesign File and try again.');
        return;
    };

    app.open(sunbrellaLogoFile);
    app.activeDocument.textFrames.itemByName('logo').parentStory.texts[0].select();
    app.copy();
    app.activeDocument.close(SaveOptions.no);

    if (file != null) {
        // DATA MANIPULATION===================================================
        // create an array of all the lines from the text loaded, each line as an array entry
        file.open("r");

        // presort is used to sort patterns alphabetically
        // Pattern name is added to the front of each line 
        // followed by 2 spaces so the pipe does not interfere with alpha sorting
        var preSortData = [];
        preSortData = file.read().split(/\r\n|\n\r|\r|\n/);
        file.close();

        var preSortDataHeader = [];
        preSortDataHeader = preSortData[0].split('|');

        // search header for "" and return array position
        var searchBrand = "DESC111";
        var PrePatternPos = -1;
        for (i = 0; i < preSortDataHeader.length && PrePatternPos < 0; i++) {
            if (searchBrand == preSortDataHeader[i]) {
                var PrePatternPos = [i];
                break;
            };
        };

        var dataByLine = [];
        for (i = 1; i < preSortData.length; i++) {
            var preThisLine = preSortData[i].split('|');
            preThisLine.unshift(preThisLine[PrePatternPos].replace(/ Wall/ig, '  Wall') + '  ');
            dataByLine = dataByLine.concat(preThisLine.join('|'));
        };

        dataByLine.sort();
        dataByLine.unshift('PatterName\|' + preSortData[0])

        // create an array of the heading information
        var dataHeader = [];
        dataHeader = dataByLine[0].split('|');

        // search header for "" and return array position
        var searchBrand = "BNAME";
        var BNAMEPos = -1;
        for (i = 0; i < dataHeader.length && BNAMEPos < 0; i++) {
            if (searchBrand == dataHeader[i]) {
                var BNAMEPos = [i];
                break;
            };
        };

        // search header for "" and return array position
        var searchBrand = "Type";
        var TypePos = -1;
        for (i = 0; i < dataHeader.length && TypePos < 0; i++) {
            if (searchBrand == dataHeader[i]) {
                var TypePos = [i];
                break;
            };
        };

        // search header for "" and return array position
        var searchBrand = "PatterName";
        var PatternPos = -1;
        for (i = 0; i < dataHeader.length && PatternPos < 0; i++) {
            if (searchBrand == dataHeader[i]) {
                var PatternPos = [i];
                break;
            };
        };

        // search header for "" and return array position
        var searchBrand = "TM";
        var TMPos = -1;
        for (i = 0; i < dataHeader.length && TMPos < 0; i++) {
            if (searchBrand == dataHeader[i]) {
                var TMPos = [i];
                break;
            };
        };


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

        // search header for "" and return array position
        var searchBrand = "DESC3";
        var DesignerPos = -1;
        for (i = 0; i < dataHeader.length && DesignerPos < 0; i++) {
            if (searchBrand == dataHeader[i]) {
                var DesignerPos = [i];
                break;
            };
        };

        // search header for "" and return array position
        var searchBrand = "C1";
        var ColorwaysPos = -1;
        for (i = 0; i < dataHeader.length && ColorwaysPos < 0; i++) {
            if (searchBrand == dataHeader[i]) {
                var ColorwaysPos = [i];
                break;
            };
        };


        // search header for "" and return array position
        var searchBrand = "FAB1";
        var Fab1Pos = -1;
        for (i = 0; i < dataHeader.length && Fab1Pos < 0; i++) {
            if (searchBrand == dataHeader[i]) {
                var Fab1Pos = [i];
                break;
            };
        };

        // search header for "" and return array position
        var searchBrand = "WIDTH";
        var WidthPos = -1;
        for (i = 0; i < dataHeader.length && WidthPos < 0; i++) {
            if (searchBrand == dataHeader[i]) {
                var WidthPos = [i];
                break;
            };
        };
        // search header for "" and return array position
        var searchBrand = "SQFT";
        var SQFTPos = -1;
        for (i = 0; i < dataHeader.length && SQFTPos < 0; i++) {
            if (searchBrand == dataHeader[i]) {
                var SQFTPos = [i];
                break;
            };
        };
        // search header for "" and return array position
        var searchBrand = "THICK";
        var THICKPos = -1;
        for (i = 0; i < dataHeader.length && THICKPos < 0; i++) {
            if (searchBrand == dataHeader[i]) {
                var THICKPos = [i];
                break;
            };
        };
        // search header for "" and return array position
        var searchBrand = "VHRPT";
        var VHRPTPos = -1;
        for (i = 0; i < dataHeader.length && VHRPTPos < 0; i++) {
            if (searchBrand == dataHeader[i]) {
                var VHRPTPos = [i];
                break;
            };
        };
        // search header for "" and return array position
        var searchBrand = "WEIGHT";
        var WEIGHTPos = -1;
        for (i = 0; i < dataHeader.length && WEIGHTPos < 0; i++) {
            if (searchBrand == dataHeader[i]) {
                var WEIGHTPos = [i];
                break;
            };
        };
        // search header for "" and return array position
        var searchBrand = "COUNTRY";
        var COUNTRYPos = -1;
        for (i = 0; i < dataHeader.length && COUNTRYPos < 0; i++) {
            if (searchBrand == dataHeader[i]) {
                var COUNTRYPos = [i];
                break;
            };
        };
        // search header for "" and return array position
        var searchBrand = "FIN1";
        var FIN1Pos = -1;
        for (i = 0; i < dataHeader.length && FIN1Pos < 0; i++) {
            if (searchBrand == dataHeader[i]) {
                var FIN1Pos = [i];
                break;
            };
        };
        // search header for "" and return array position
        var searchBrand = "TEST1";
        var TEST1Pos = -1;
        for (i = 0; i < dataHeader.length && TEST1Pos < 0; i++) {
            if (searchBrand == dataHeader[i]) {
                var TEST1Pos = [i];
                break;
            };
        };
        // search header for "" and return array position
        var searchBrand = "QLT1";
        var QLT1Pos = -1;
        for (i = 0; i < dataHeader.length && QLT1Pos < 0; i++) {
            if (searchBrand == dataHeader[i]) {
                var QLT1Pos = [i];
                break;
            };
        };
        // search header for "" and return array position
        var searchBrand = "DESC4";
        var DESC4Pos = -1;
        for (i = 0; i < dataHeader.length && DESC4Pos < 0; i++) {
            if (searchBrand == dataHeader[i]) {
                var DESC4Pos = [i];
                break;
            };
        };
        // search header for "" and return array position
        var searchBrand = "COORDINATE";
        var COORDINATEPos = -1;
        for (i = 0; i < dataHeader.length && COORDINATEPos < 0; i++) {
            if (searchBrand == dataHeader[i]) {
                var COORDINATEPos = [i];
                break;
            };
        };
        createStyles();

        if (test) {
            var loopStart = 1110;
            var loopEnd = 1115;
        } else {
            var loopStart = 0;
            var loopEnd = dataByLine.length;
        }

        // ===========================================================================================
        for (var i = loopStart; i < loopEnd; i++) {
            var thisLine = dataByLine[i].split('|');
            if (i != loopEnd - 1) {
                var nextLine = dataByLine[i + 1].split('|');
            }
            
            var thisBrand = thisLine[BNAMEPos].replace(/ +$/, '');
            var thisType = thisLine[TypePos].replace(/ +$/, '');
            var thisPattern = thisLine[PatternPos].replace(/ +/g, ' ').replace(/ +$/, '');
            var thisTM = thisLine[TMPos].replace(/ +$/, '');
            thisTM = ''; // not using TM at this time
            var thisSKU = thisLine[SKUPos].replace(/ +$/, '');
            var nextSKU = '';
            if (i != loopEnd) {
                var nextSKU = nextLine[SKUPos].replace(/ +$/, '');
            }
            var thisPrice = thisLine[PricePos];
            var thisDesigner = thisLine[DesignerPos].replace(/ +$/, '');
            var thisContent1 = thisLine[Fab1Pos].replace(/ +$/, '');
            var thisWidth = thisLine[WidthPos];
            var thisSqFt = thisLine[SQFTPos];
            var thisThick = thisLine[THICKPos];
            var thisRepeat = thisLine[VHRPTPos].replace(/ +$/, '');
            var thisWeight = thisLine[WEIGHTPos];
            var thisCountry = thisLine[COUNTRYPos].replace(/ +$/, '');
            var thisCopyright = thisLine[DESC4Pos].replace(/ +$/, '');

            // Sunbrella flag ========================================================================
            if (thisDesigner == 'Sunbrella' || thisDesigner == 'SUNBRELLA' || thisLine.join().search(/Sunbrella/i) > -1) {
                var sunbrellaFlag = true;
            } else {
                var sunbrellaFlag = false;
            }

            if (sunbrellaFlag && thisCopyright == '') {
                var thisCopyright = 'Sunbrella\u00AE is a registered\n\ttrademark of Glen Raven, Inc.'
            }

            // INDOOR/OUTDOOR =======================================================================
            if (dataByLine[i].search(/Indoor\/Outdoor/i) > -1) {
                thisDesigner = 'INDOOR/OUTDOOR FABRIC';
            };

            // count to see if thie will fit in one column. 65 is max ===============================
            var lineCount = 0;
            var colorLineCount = 0; // number of color lines
            var lineCountThresh = 65;
            if (sunbrellaFlag) {
                lineCountThresh = lineCountThresh - 2;
            };
            var twoCol = false;
            for (var k = 0; k < thisLine.length; k++) {
                if (thisLine[k].replace(/ +$/, '') != '') {
                    lineCount++
                    if (k > 71) {
                        colorLineCount++
                    }
                };
            };
            var otherLineCount = lineCount - colorLineCount + 7; // number of non-color info
            var testCalc = parseInt(ColorwaysPos) + colorLineCount - otherLineCount;
            
            if (lineCount > lineCountThresh) { // flag for 2 columns
                twoCol = true;
                var twoColNum = 0;
            }
            // end line count setup =================================================================

            // conditional to skip certain entries ==================================================
            if (thisPrice == '$0' || thisPrice == '' || thisPrice == '$' || thisPrice == undefined || thisContent1 == undefined || thisWidth == undefined || thisSKU.charAt(0) == 'P' || thisPattern == 'Walden II' || thisPattern == 'Ocelot II' || thisPattern == 'Rapallo II' || thisSKU == '8875' || (thisSKU == 'L8875' && thisSKU == nextSKU)) {
                continue;
            }

            if (thisBrand != selectedBrand) {
                continue;
            }

            //if (selectedBrand != 'Larsen') {
                if (thisType != selectedType) {
                    continue;
                }
            // } else { // selected brand is Larsen
            //     if (selectedType != 'Leather') {
            //         if (thisType != selectedType) {
            //             continue;
            //         }
            //     } else { // selected Type is Leather
            //         if (thisType != 'Fabric' || thisContent1 != '100% Leather') {
            //             continue;
            //         }
            //     }
            //     if (selectedType == 'Fabric' && thisContent1 == '100% Leather') {
            //         continue;
            //     }
            // }

            // fill in the content ========================================================

            // add Pattern, Price and Designer ============================================
            function addHeader() {
                var myTable = app.selection[0].tables.add();
                with (myTable) {
                    columnCount = 2;
                    bodyRowCount = 1;
                    bottomBorderStrokeWeight = 0;
                    topBorderStrokeWeight = 0;
                    leftBorderStrokeWeight = 0;
                    rightBorderStrokeWeight = 0;
                };
                with (myTable.cells[0]) {
                    label = thisSKU + 'cell1';
                    height = '0.0417 in';
                    bottomEdgeStrokeWeight = '0.25 pt';
                    rightEdgeStrokeWeight = 0;
                    width = '1.844 in';
                    leftInset = 0;
                    rightInset = 0;
                    topInset = 0;
                    bottomInset = '0.025 in';
                    contents = thisPattern + ' <TM>' + thisTM + '#<SKU>' + thisSKU;
                    texts[0].appliedParagraphStyle = doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Pattern');
                };
                with (myTable.cells[1]) {
                    label = thisSKU + 'cell2';
                    height = '0.0417 in';
                    bottomEdgeStrokeWeight = '0.25 pt';
                    rightEdgeStrokeWeight = 0;
                    width = '0.4072 in';
                    leftInset = 0;
                    rightInset = 0;
                    topInset = 0;
                    bottomInset = '0.025 in';
                    verticalJustification = VerticalJustification.BOTTOM_ALIGN;
                    contents = thisPrice;
                    texts[0].appliedParagraphStyle = doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Price');
                };
                app.selection[0].contents = '<Pattern>\r';

                //
                if (thisDesigner.replace(/sunbrella/i, '').replace(/ +/g, ' ').length > 1) {
                    var myNewString = '<Designer>' + thisDesigner + '\r';
                } else {
                    var myNewString = '#@#\r';
                }
                app.selection[0].contents = myNewString;
            };
            addHeader();

            // add SKUs and colors ======================================================================
            if (twoCol) {
                function addSKUs1of2() {
                    var thisColorwaysArray = ['<SKUs>'];
                    for (var l = ColorwaysPos; l < (parseInt(ColorwaysPos) + colorLineCount - otherLineCount); l++) {
                        if (thisLine[l] != ' ') {
                            thisColorwaysArray = thisColorwaysArray.concat(thisLine[l])
                        };
                    };
                    var thisColorways = thisColorwaysArray.join('\n');
                    var myNewString = thisColorways.replace(/(-\d{2,3}) /g, '$1\t').replace(/\n$/, '') + '\r';

                    app.selection[0].contents = myNewString;
                };
                function addSKUs2of2() {
                    var thisColorwaysArray = ['<SKUs>'];
                    for (var m = (parseInt(ColorwaysPos) + colorLineCount - otherLineCount); m < thisLine.length; m++) {
                        if (thisLine[m] != ' ') {
                            thisColorwaysArray = thisColorwaysArray.concat(thisLine[m])
                        };
                    };
                    var thisColorways = thisColorwaysArray.join('\n');
                    var myNewString = thisColorways.replace(/(-\d{2,3}) /g, '$1\t').replace(/\n$/, '') + '\r';

                    app.selection[0].contents = myNewString;
                };
                addSKUs1of2();
            } else {
                function addSKUs() {
                    var thisColorwaysArray = ['<SKUs>'];
                    for (var j = ColorwaysPos; j < thisLine.length; j++) {
                        if (thisLine[j] != ' ') {
                            thisColorwaysArray = thisColorwaysArray.concat(thisLine[j])
                        };
                    };
                    var thisColorways = thisColorwaysArray.join('\n');
                    var myNewString = thisColorways.replace(/(-\d{2,3}) /g, '$1\t').replace(/\n$/, '') + '\r';

                    app.selection[0].contents = myNewString;
                };
                addSKUs();
            };

            // add Content and Specs ====================================================================
            function addSpecs() {
                var j = Fab1Pos.valueOf();
                if (thisLine[j] !== '') {
                    var thisContents = '<Contents>Contents:\t' + thisLine[j];
                    j++
                    for (j = j; dataHeader[j].match(/FAB\d/) != null; j++) {
                        if (thisLine[j] != '' && thisLine[j].charAt(0) != ' ') {
                            thisContents = thisContents + ', ' + thisLine[j];
                        }
                    }
                }

                // special case for Nerello F4862
                if (thisSKU.replace(/\-\d+/,'') == 'F4862') {
                    thisContents = '<Contents>Contents:\t63% Polyester, 19% Cotton, 9% Linen, 9% Viscose\nGround: 36% Cotton, 30% Polyester, 17% Linen, 17% Viscose'
                }
                // end special case

                var nbsp = String.fromCharCode(160);
                var myNewString = thisContents.replace(/% */g, '%' + nbsp) + '\r';

                app.selection[0].contents = myNewString;

                if (sunbrellaFlag) {
                    var myNewString = '<Spec2s>';
                } else {
                    var myNewString = '<Spec2>';
                }

                // WIDTH
                if (thisWidth !== '') {
                    myNewString = myNewString + 'Width:\t' + thisWidth + '\n';
                }
                if (thisSqFt !== '') {
                    myNewString = myNewString + 'Sq.Ft.:\t' + thisSqFt + ' Average\n';
                }
                if (thisThick !== '') {
                    myNewString = myNewString + 'Thickness:\t' + thisThick + '\n';
                }
                if (thisRepeat !== '') {
                    myNewString = myNewString + 'Repeat:\t' + thisRepeat + '\n';
                }
                if (thisWeight !== '') {
                    myNewString = myNewString + 'Weight:\t' + thisWeight + '\n';
                }
                if (thisCountry !== '' && thisCountry !== 'To Be Advised' && PGSwitch == 0) {
                    myNewString = myNewString + 'Origin:\t' + thisCountry + '\n';
                }

                var j = FIN1Pos.valueOf();
                if (thisLine[j] !== '') {
                    myNewString = myNewString + 'Finish:\t' + thisLine[j] + '\n';
                    j++
                    for (j = j; dataHeader[j].charAt(0) == 'F' && dataHeader[j].charAt(1) == 'I'; j++) {
                        if (thisLine[j] != '' && thisLine[j].charAt(0) != ' ') {
                            myNewString = myNewString + '\t' + thisLine[j] + '\n';
                        }
                    }
                }

                var j = TEST1Pos.valueOf();
                if (thisLine[j] !== '') {
                    myNewString = myNewString + 'Testing:\t' + thisLine[j] + '\n';
                    j++
                    for (j = j; dataHeader[j].charAt(0) == 'T'; j++) {
                        if (thisLine[j] != '' && thisLine[j].charAt(0) != ' ') {
                            myNewString = myNewString + '\t' + thisLine[j] + '\n';
                        }
                    }
                }

                var j = QLT1Pos.valueOf();
                if (thisLine[j] !== '') {
                    myNewString = myNewString + 'Qualities:\t' + thisLine[j] + '\n';
                    j++
                    for (j = j; dataHeader[j].charAt(0) == 'Q' && dataHeader[j].charAt(3) != 'N'; j++) {
                        if (thisLine[j] != '' && thisLine[j].charAt(0) != ' ') {
                            myNewString = myNewString + '\t' + thisLine[j] + '\n';
                        }
                    }
                    if (thisCopyright !== '' && thisLine[j].charAt(0) != ' ') {
                        myNewString = myNewString + '\t\u00A9 ' + thisCopyright + '\n';
                    }
                } else {
                    if (thisCopyright !== '' && thisLine[j].charAt(0) != ' ') {
                        myNewString = myNewString + 'Qualities:\t\u00A9 ' + thisCopyright + '\n';
                    }
                }
                var j = COORDINATEPos.valueOf();
                if (thisLine[j] !== '' && thisLine[j].charAt(0) != ' ') {
                    myNewString = myNewString + 'Coordinates:\t' + thisLine[j].replace(/ +$/, '') + '\n';
                    j++
                    for (j = j; dataHeader[j].charAt(0) == 'C' && dataHeader[j].charAt(1) == 'O' && dataHeader[j].charAt(2) == 'O'; j++) {
                        if (thisLine[j] != '' && thisLine[j].charAt(0) != ' ') {
                            myNewString = myNewString + '\t' + thisLine[j].replace(/ +$/, '') + '\n';
                        }
                    }
                }
                myNewString = myNewString.replace(/\n$/, '\r');

                app.selection[0].contents = myNewString;
                if (sunbrellaFlag) {
                    app.selection[0].contents = '<SunLogo>';
                    app.paste();
                    app.selection[0].contents = '\r';
                };
            }; 
            addSpecs();

            if (twoCol) {
                addHeader();
                addSKUs2of2();
                addSpecs();
            };
            // END FILLING IN CONTENT AND LOOP TO NEXT LINE OF DATA =============================== 
        };

        // use GREP Replace to apply character style        
        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = '<Pattern>';
        app.changeGrepPreferences.appliedParagraphStyle = doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Pattern');
        app.changeGrepPreferences.changeTo = '$0';
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = '<Pattern>';
        app.findGrepPreferences.appliedParagraphStyle = doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Pattern');
        app.changeGrepPreferences.changeTo = '';
        app.selection[0].parentStory.changeGrep();

        // use GREP Replace to apply character style        
        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = ' ?<TM>TM';
        app.changeGrepPreferences.appliedCharacterStyle = doc.characterStyles.itemByName('TM');
        app.changeGrepPreferences.changeTo = 'TM';
        app.selection[0].parentStory.changeGrep();

        // use GREP Replace to apply character style        
        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = ' ?<TM>';
        app.changeGrepPreferences.appliedCharacterStyle = doc.characterStyles.itemByName('TM');
        app.changeGrepPreferences.changeTo = ' ';
        app.selection[0].parentStory.changeGrep();

        // use GREP Replace to apply character style        
        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = '#<SKU>(\\w+)\\s*$';
        app.changeGrepPreferences.appliedCharacterStyle = doc.characterStyles.itemByName('White Out');
        app.changeGrepPreferences.appliedParagraphStyle = doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Pattern');
        app.changeGrepPreferences.changeTo = '#$1';
        app.selection[0].parentStory.changeGrep();

        // use GREP Replace to apply character style        
        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = '<Designer>(.+)';
        app.changeGrepPreferences.appliedCharacterStyle = doc.characterStyles.itemByName('Designer/InOut');
        app.changeGrepPreferences.appliedParagraphStyle = doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Designer');
        app.changeGrepPreferences.changeTo = '$1';
        app.selection[0].parentStory.changeGrep();

        // use GREP Replace to apply character style        
        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = 'INDOOR\/OUTDOOR FABRIC';
        app.changeGrepPreferences.appliedCharacterStyle = doc.characterStyles.itemByName('Designer/InOut');
        app.changeGrepPreferences.appliedParagraphStyle = doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Designer');
        app.changeGrepPreferences.changeTo = '$0';
        app.selection[0].parentStory.changeGrep();

        // use GREP Replace to apply character style        
        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = '#@#';
        app.changeGrepPreferences.appliedCharacterStyle = doc.characterStyles.itemByName('White Out');
        app.changeGrepPreferences.appliedParagraphStyle = doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Designer');
        app.changeGrepPreferences.changeTo = '#';
        app.selection[0].parentStory.changeGrep();

        // use GREP Replace to apply character style        
        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = '<SKUs>\\n(\.)';
        app.changeGrepPreferences.appliedCharacterStyle = doc.characterStyles.itemByName('Base');
        app.changeGrepPreferences.appliedParagraphStyle = doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('SKUs');
        app.changeGrepPreferences.changeTo = '$1';
        app.selection[0].parentStory.changeGrep();

        // use GREP Replace to apply character style        
        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = '<Contents>C';
        app.changeGrepPreferences.appliedCharacterStyle = doc.characterStyles.itemByName('Base');
        app.changeGrepPreferences.appliedParagraphStyle = doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Specs1');
        app.changeGrepPreferences.changeTo = 'C';
        app.selection[0].parentStory.changeGrep();


        // use GREP Replace to apply character style        
        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = '<Spec2>(.)';
        app.changeGrepPreferences.appliedCharacterStyle = doc.characterStyles.itemByName('Base');
        app.changeGrepPreferences.appliedParagraphStyle = doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Specs2');
        app.changeGrepPreferences.changeTo = '$1';
        app.selection[0].parentStory.changeGrep();

        // use GREP Replace to apply character style        
        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = '<Spec2s>(.)';
        app.changeGrepPreferences.appliedCharacterStyle = doc.characterStyles.itemByName('Base');
        app.changeGrepPreferences.appliedParagraphStyle = doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Specs2s');
        app.changeGrepPreferences.changeTo = '$1';
        app.selection[0].parentStory.changeGrep();

        // use GREP Replace to apply character style        
        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = '<SunLogo>';
        app.changeGrepPreferences.appliedCharacterStyle = doc.characterStyles.itemByName('Base');
        app.changeGrepPreferences.appliedParagraphStyle = doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Sunbrella');
        app.changeGrepPreferences.changeTo = '$0';
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = ", Pile:"
        app.changeGrepPreferences.changeTo = "\\nPile:";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = ", Embroidery:"
        app.changeGrepPreferences.changeTo = "\\nEmbroidery:";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "GROUND"
        app.changeGrepPreferences.changeTo = "Ground:";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = ", Ground:"
        app.changeGrepPreferences.changeTo = "\\nGround:";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = ", Base:"
        app.changeGrepPreferences.changeTo = "\\nGround:";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Ground:\(\\S\)"
        app.changeGrepPreferences.changeTo = "Ground: $1";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "~2 Sunbrell"
        app.changeGrepPreferences.changeTo = "Sunbrell";
        app.selection[0].parentStory.changeGrep();
        
        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Sunbrella fibers"
        app.changeGrepPreferences.changeTo = "Sunbrella\~r fibers";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "\~r"
        app.changeGrepPreferences.changeTo = "$0";
        app.changeGrepPreferences.appliedCharacterStyle = doc.characterStyles.itemByName('Superscript');
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "<SunLogo>"
        app.changeGrepPreferences.changeTo = "";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "antiq silver"
        app.changeGrepPreferences.changeTo = "antique silver";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "\(\[\\l\\u\]\),\(\\S\)"
        app.changeGrepPreferences.changeTo = "$1, $2";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "45%~SVis.40%~SPolyester.15%~SL"
        app.changeGrepPreferences.changeTo = "45%~SViscose, 40%~SPolyester, 15%~SLinen";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Ground: 68%~SPoly, 21%~SLinen, 11%~SCot"
        app.changeGrepPreferences.changeTo = "Ground: 68%~SPolyester, 21%~SLinen, 11%~SCotton";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Ground: 36%~SCot 30%~SPoly 17%~SLin"
        app.changeGrepPreferences.changeTo = "Ground: 36%~SCotton, 30%~SPolyester, 17%~SLinen";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Ground: 50%~SCot 35%~SVis 15%~SLin"
        app.changeGrepPreferences.changeTo = "Ground: 50%~SCotton, 35%~SViscose, 15%~SLinen";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Ground: 68%~SPol, 21%~SLi, 11%~SCo"
        app.changeGrepPreferences.changeTo = "Ground: 68%~SPolyester, 21%~SLinen, 11%~SCotton";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Ground: 45%~SVis.40%~SPoly.15%~SL"
        app.changeGrepPreferences.changeTo = "Ground: 45%~SViscose, 40%~SPolyester, 15%~SLinen";
        app.selection[0].parentStory.changeGrep();
        
        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "60%~SPaper, 40%~SBanana Fiber"
        app.changeGrepPreferences.changeTo = "60%~SPaper, 40%~SBanana~SFiber";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Poly\\\>"
        app.changeGrepPreferences.changeTo = "Polyester";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Cot\\\>"
        app.changeGrepPreferences.changeTo = "Cotton";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Cott\\\>"
        app.changeGrepPreferences.changeTo = "Cotton";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Lin\\\>"
        app.changeGrepPreferences.changeTo = "Linen";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Vis\\\.\?\\\>"
        app.changeGrepPreferences.changeTo = "Viscose";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Lansdowne Bull\\w+ Fr\\w*"
        app.changeGrepPreferences.changeTo = "Lansdowne Bullion Fringe";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Lansdowne Caterpilla"
        app.changeGrepPreferences.changeTo = "Lansdowne Caterpillar Braid";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Lansdowne Cut Ruche"
        app.changeGrepPreferences.changeTo = "Lansdowne Cut Ruche";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Lansdowne Fan Edge"
        app.changeGrepPreferences.changeTo = "Lansdowne Fan Edge";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Lansdowne Herring Tp"
        app.changeGrepPreferences.changeTo = "Lansdowne Herringbone Tape ";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Lansdowne Narrow Rp"
        app.changeGrepPreferences.changeTo = "Lansdowne Narrow Rope";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Lansdowne Rope"
        app.changeGrepPreferences.changeTo = "Lansdowne Rope";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Lansdowne Ruche Drop"
        app.changeGrepPreferences.changeTo = "Lansdowne Ruche Drop";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Lansdowne Scal Tass"
        app.changeGrepPreferences.changeTo = "Lansdowne Scalloped Tassel Fringe";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Lansdowne Stem Braid"
        app.changeGrepPreferences.changeTo = "Lansdowne Stem Braid";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Lansdowne Tas\\w* Tie\\w*"
        app.changeGrepPreferences.changeTo = "Lansdowne Tassel Tieback";
        app.selection[0].parentStory.changeGrep();
        
        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Botanique Spectacula\\\>"
        app.changeGrepPreferences.changeTo = "Botanique Spectaculaire~SII";
        app.selection[0].parentStory.changeGrep();

        app.findGrepPreferences = NothingEnum.nothing;
        app.changeGrepPreferences = NothingEnum.nothing;
        app.findGrepPreferences.findWhat = "Virgin Wool"
        app.changeGrepPreferences.changeTo = "Virgin~SWool";
        app.selection[0].parentStory.changeGrep();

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
        horizontalMeasurementUnits = ph;
        verticalMeasurementUnits = pv;
    };
}


function dialog() {
    // Make certain that user interaction (display of dialogs, etc.) is turned on.
    app.scriptPreferences.userInteractionLevel = UserInteractionLevels.interactWithAll;

    // DIALOG BOX =========================================================
    var myLabelWidth = 125;
    var myDialog = app.dialogs.add({
        name: "Price List Options"
    });
    with (myDialog.dialogColumns.add()) {
        with (borderPanels.add()) {
            with (dialogColumns.add()) {
                with (dialogRows.add()) {
                    with (dialogColumns.add()) {
                        staticTexts.add({
                            staticLabel: "Include Country of Origin?",
                        });
                    }
                    with (dialogColumns.add()) {
                        var outputDropdown = dropdowns.add({
                            stringList: ["Yes", "No"],
                            selectedIndex: 1
                        });
                    }
                }
                with (dialogRows.add()) {
                    with (dialogColumns.add()) {
                        staticTexts.add({
                            staticLabel: "Brand:",
                        });
                    }
                    with (dialogColumns.add()) {
                        var BrandDropdown = dropdowns.add({
                            stringList: ["Colefax And Fowler", "Cowtan & Tout", "Jane Churchill", "Larsen", "Manuel Canovas"],
                            selectedIndex: 0
                        });
                    }
                }
                with (dialogRows.add()) {
                    with (dialogColumns.add()) {
                        staticTexts.add({
                            staticLabel: "Type:",
                        });
                    }
                    with (dialogColumns.add()) {
                        var TypeDropdown = dropdowns.add({
                            stringList: ["Fabrics", "Wallcoverings", "Trimmings", "Leathers"],
                            selectedIndex: 0
                        });
                    }
                }
            }
        }

        // declare results ====================================================
        var myResult = myDialog.show();
        if (myResult == true) {
            switch (outputDropdown.selectedIndex) {
                //Frame number
                case 0:
                    var output = 0;
                    break;
                case 1:
                    var output = 1;
                    break;
            }

            switch (BrandDropdown.selectedIndex) {
                case 0:
                    var brand = 'Colefax And Fowler';
                    break;
                case 1:
                    var brand = 'Cowtan & Tout';
                    break;
                case 2:
                    var brand = 'Jane Churchill';
                    break;
                case 3:
                    var brand = 'Larsen';
                    break;
                case 4:
                    var brand = 'Manuel Canovas';
                    break;
            }

            switch (TypeDropdown.selectedIndex) {
                case 0:
                    var type = 'Fabric';
                    break;
                case 1:
                    var type = 'Wallcovering';
                    break;
                case 2:
                    var type = 'Trim';
                    break;
                case 3:
                    var type = 'Leather';
                    break;
            }


            myDialog.destroy();
            var dialogData = [];
            dialogData[0] = output;
            // dialogData[0] = 1;
            dialogData[1] = brand;
            dialogData[2] = type;

            return dialogData;
        } else {
            myDialog.destroy();
            var dialogData = [];
            return dialogData;
        }
    }
    //END DIALOG BOX ======================================================
}


function resetStyles(doc) {
    app.selection[0].contents = 'StyleResetMarker\r';
    // use GREP Replace to apply character style        
    app.findGrepPreferences = NothingEnum.nothing;
    app.changeGrepPreferences = NothingEnum.nothing;
    app.findGrepPreferences.findWhat = 'StyleResetMarker\r';
    app.changeGrepPreferences.appliedCharacterStyle = doc.characterStyles.itemByName('Base');
    app.changeGrepPreferences.appliedParagraphStyle = doc.paragraphStyleGroups.itemByName('Main Pages').paragraphStyles.itemByName('Pattern');
    app.changeGrepPreferences.changeTo = '$0';
    app.selection[0].parentStory.changeGrep();

    app.findGrepPreferences = NothingEnum.nothing;
    app.changeGrepPreferences = NothingEnum.nothing;
    app.findGrepPreferences.findWhat = 'StyleResetMarker\r';
    app.changeGrepPreferences.changeTo = '';
    app.selection[0].parentStory.changeGrep();
}


function createStyles() {

    var doc = app.activeDocument;
    with (doc.viewPreferences)
    // save current measurement units
    {
        var ph = horizontalMeasurementUnits;
        var pv = verticalMeasurementUnits;
        // set measurement units:
        horizontalMeasurementUnits = MeasurementUnits.pixels;
        verticalMeasurementUnits = MeasurementUnits.pixels;
    };






    // try swatch and create if does not exist =========================
    try {
        mySwatch = doc.swatches.item("Blue");
        mySwatch.name;
    } catch (myError) {

        var newColor = doc.colors.add({
            name: "Blue",
            space: 1666336578,
            model: 1886548851,
            colorValue: [0, 0, 255]
        });
    };

    // try swatch and create if does not exist =========================
    try {
        mySwatch = doc.swatches.item("Hyperlink");
        mySwatch.name;
    } catch (myError) {

        var newColor = doc.colors.add({
            name: "Hyperlink",
            space: 1129142603,
            model: 1886548851,
            colorValue: [86, 57, 0, 16]
        });
    };

    // try swatch and create if does not exist =========================
    try {
        mySwatch = doc.swatches.item("PANTONE 200 C");
        mySwatch.name;
    } catch (myError) {

        var newColor = doc.colors.add({
            name: "PANTONE 200 C",
            space: 1665941826,
            model: 1936748404,
            colorValue: [41.5686274509804, 66, 34]
        });
    };

    // try swatch and create if does not exist =========================
    try {
        mySwatch = doc.swatches.item("PANTONE 201 C");
        mySwatch.name;
    } catch (myError) {

        var newColor = doc.colors.add({
            name: "PANTONE 201 C",
            space: 1665941826,
            model: 1936748404,
            colorValue: [36.8627450980392, 53, 23]
        });
    };

    // try character style and create if does not exist =========================
    try {
        var myCharacterStyle = doc.characterStyles.item("Designer/InOut");
        myCharacterStyle.name;
    } catch (myError) {

        doc.characterStyles.add({
            appliedFont: "Optima LT Std",
            baselineShift: "-1 pt",
            capitalization: 1634493296,
            fontStyle: "Roman",
            kerningMethod: "Metrics",
            leading: 10,
            name: "Designer/InOut",
            pointSize: "8 pt",
            position: 1852797549,
            fillColor: "Black",
            fillTint: 1851876449,
            previewColor: 1851876449,
        });
    };


    // try character style and create if does not exist =========================
    try {
        var myCharacterStyle = doc.characterStyles.item("Base");
        myCharacterStyle.name;
    } catch (myError) {

        doc.characterStyles.add({
            appliedFont: "Optima LT Std",
            fontStyle: "Roman",
            name: "Base",
            fillColor: "Black",
        });
    };


    // try character style and create if does not exist =========================
    try {
        var myCharacterStyle = doc.characterStyles.item("White Out");
        myCharacterStyle.name;
    } catch (myError) {

        doc.characterStyles.add({
            name: "White Out",
            pointSize: "0.1 pt",
            fillColor: "Paper",
            fillTint: 1851876449,
            previewColor: 1851876449,
        });
    };

    // try character style and create if does not exist =========================
    try {
        var myCharacterStyle = doc.characterStyles.item("TM");
        myCharacterStyle.name;
    } catch (myError) {

        doc.characterStyles.add({
            baselineShift: "-0.5 pt",
            name: "TM",
            position: 1936749411,
            fillColor: "Black",
            fillTint: 1851876449,
            previewColor: 1851876449,
        });
    };

    // try character style and create if does not exist =========================
    try {
        var myCharacterStyle = doc.characterStyles.item("Bold");
        myCharacterStyle.name;
    } catch (myError) {

        doc.characterStyles.add({
            fontStyle: "Bold",
            name: "Bold",
            fillColor: "Black",
            fillTint: 1851876449,
            previewColor: 1851876449,
        });
    };

    // try character style and create if does not exist =========================
    try {
        var myCharacterStyle = doc.characterStyles.item("lower, not bold");
        myCharacterStyle.name;
    } catch (myError) {

        doc.characterStyles.add({
            capitalization: 1852797549,
            fontStyle: "Regular",
            name: "lower, not bold",
            fillColor: "Black",
            fillTint: 1851876449,
            previewColor: 1851876449,
        });
    };

    // try character style and create if does not exist =========================
    try {
        var myCharacterStyle = doc.characterStyles.item("Hyperlink");
        myCharacterStyle.name;
    } catch (myError) {

        doc.characterStyles.add({
            name: "Hyperlink",
            underline: true,
            fillColor: "Hyperlink",
            fillTint: 1851876449,
            previewColor: 1851876449,
        });
    };

    // try character style and create if does not exist =========================
    try {
        var myCharacterStyle = doc.characterStyles.item("Superscript");
        myCharacterStyle.name;
    } catch (myError) {

        doc.characterStyles.add({
            name: "Superscript",
            fillColor: "Black",
            fillTint: 1851876449,
            position: 1936749411,
            previewColor: 1851876449,
        });
    };
    
    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyles.item("[Basic Paragraph]");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyles.add({
            appliedFont: "Optima LT Std",
            fontStyle: "Medium",

            name: "[Basic Paragraph]",
            pointSize: "8 pt",
            properties: "[Basic Paragraph]",
            tabList: [],
            bunriKinshi: true,
            fillColor: "Black",
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };

    /*
        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Logos")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Logos"
            });
        }

        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Logos").paragraphStyles.item("Colefax and Fowler");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Logos").paragraphStyles.add({
                appliedFont: "Serlio LH",
                capitalization: 1936548720,
                justification: 1667591796,
                name: "Colefax and Fowler",
                pointSize: "36 pt",
                properties: "Colefax and Fowler",
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Logos")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Logos"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Logos").paragraphStyles.item("Cowtan & Tout");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Logos").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                capitalization: 1936548720,
                justification: 1667591796,
                name: "Cowtan & Tout",
                pointSize: "60 pt",
                properties: "Cowtan & Tout",
                tabList: [],
                tracking: 80,
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Logos")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Logos"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Logos").paragraphStyles.item("Manuel Canovas");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Logos").paragraphStyles.add({
                appliedFont: "Trajan",
                capitalization: 1634493296,
                justification: 1667591796,
                name: "Manuel Canovas",
                pointSize: "16 pt",
                properties: "Manuel Canovas",
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Logos")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Logos"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Logos").paragraphStyles.item("WALLS/EDGE");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Logos").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                capitalization: 1634493296,
                name: "WALLS/EDGE",
                pointSize: "8 pt",
                properties: "WALLS/EDGE",
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Logos")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Logos"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Logos").paragraphStyles.item("Jane Churchill");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Logos").paragraphStyles.add({
                appliedFont: "News Gothic MT",
                justification: 1667591796,
                name: "Jane Churchill",
                pointSize: "24 pt",
                properties: "Jane Churchill",
                tabList: [],
                tracking: 45,
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };

        // try paragraph style and create if does not exist =========================


        
        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Logos")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Logos"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Logos").paragraphStyles.item("Larsen");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Logos").paragraphStyles.add({
                appliedFont: "Larson Logo",
                capitalization: 1936548720,
                justification: 1667591796,
                name: "Larsen",
                pointSize: "30 pt",
                properties: "Larsen",
                tabList: [],
                tracking: 80,
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };




        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Logos")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Logos"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Logos").paragraphStyles.item("Paris");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Logos").paragraphStyles.add({
                appliedFont: "Palace Script MT",
                justification: 1667591796,
                name: "Paris",
                pointSize: "18 pt",
                properties: "Paris",
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Terms and Conditions")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Terms and Conditions"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Terms and Conditions").paragraphStyles.item("Main Body");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Terms and Conditions").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                fontStyle: "Roman",
                justification: 1818915700,
                leftIndent: '0.5"',
                name: "Main Body",
                pointSize: "10 pt",
                properties: "Main Body",
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Terms and Conditions")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Terms and Conditions"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Terms and Conditions").paragraphStyles.item("Header 1");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Terms and Conditions").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                capitalization: 1634493296,
                fontStyle: "Bold",
                name: "Header 1",
                pointSize: "10 pt",
                properties: "Header 1",
                ruleBelow: true,
                ruleBelowLineWeight: "0.25 pt",
                ruleBelowOffset: "0.02756 pt",
                spaceAfter: '0.23622047244094"',
                spaceBefore: '0.2362"',
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Terms and Conditions")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Terms and Conditions"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Terms and Conditions").paragraphStyles.item("Header 2");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Terms and Conditions").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                capitalization: 1634493296,
                fontStyle: "Roman",

                justification: 1818915700,
                leftIndent: '0.5"',
                name: "Header 2",
                pointSize: "10 pt",
                properties: "Header 2",
                ruleBelow: true,
                ruleBelowLeftIndent: '0.5"',
                ruleBelowLineWeight: "0.25 pt",
                ruleBelowOffset: "0.0276 pt",
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Wallpaper Instructions")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Wallpaper Instructions"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Wallpaper Instructions").paragraphStyles.item("Body Style 1");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Wallpaper Instructions").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                fontStyle: "Roman",

                justification: 1818915700,
                name: "Body Style 1",
                pointSize: "10 pt",
                properties: "Body Style 1",
                spaceAfter: '0.15"',
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Wallpaper Instructions")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Wallpaper Instructions"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Wallpaper Instructions").paragraphStyles.item("Body Style 2");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Wallpaper Instructions").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                fontStyle: "Roman",

                justification: 1818915700,
                leftIndent: '0.25"',
                name: "Body Style 2",
                pointSize: "10 pt",
                properties: "Body Style 2",
                spaceAfter: '0.15"',
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Wallpaper Instructions")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Wallpaper Instructions"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Wallpaper Instructions").paragraphStyles.item("List 1");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Wallpaper Instructions").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                firstLineIndent: '-0.75"',
                fontStyle: "Roman",

                justification: 1818915700,
                leftIndent: '1"',
                name: "List 1",
                pointSize: "10 pt",
                properties: "List 1",
                spaceAfter: '0.15"',
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Wallpaper Instructions")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Wallpaper Instructions"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Wallpaper Instructions").paragraphStyles.item("Bold 1");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Wallpaper Instructions").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                fontStyle: "Bold",

                justification: 1818915700,
                name: "Bold 1",
                properties: "Bold 1",
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Wallpaper Instructions")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Wallpaper Instructions"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Wallpaper Instructions").paragraphStyles.item("Header1");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Wallpaper Instructions").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                capitalization: 1634493296,
                fontStyle: "Bold",

                justification: 1818915700,
                name: "Header1",
                pointSize: "10 pt",
                properties: "Header1",
                ruleBelow: true,
                ruleBelowLineWeight: "0.25 pt",
                ruleBelowOffset: "0.02756 pt",
                spaceAfter: '0.15"',
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Alpha Index")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Alpha Index"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Alpha Index").paragraphStyles.item("Alpha Index Content Header");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Alpha Index").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                capitalization: 1634493296,
                fontStyle: "Bold",
                name: "Alpha Index Content Header",
                pointSize: "7 pt",
                properties: "Alpha Index Content Header",
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Alpha Index")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Alpha Index"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Alpha Index").paragraphStyles.item("Alpha Body Text");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Alpha Index").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                capitalization: 1634493296,
                fontStyle: "Roman",

                name: "Alpha Body Text",
                pointSize: "7 pt",
                properties: "Alpha Body Text",
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Showrooms")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Showrooms"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Showrooms").paragraphStyles.item("Header");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Showrooms").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                capitalization: 1634493296,
                fontStyle: "Bold",

                name: "Header",
                pointSize: "10 pt",
                properties: "Header",
                ruleBelow: true,
                ruleBelowLineWeight: "0.25 pt",
                ruleBelowOffset: "0.02756 pt",
                spaceAfter: '0.1875"',
                spaceBefore: '0.75"',
                spanColumnType: 1936745326,
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Showrooms")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Showrooms"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Showrooms").paragraphStyles.item("Territory");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Showrooms").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                fontStyle: "Bold",
                hyphenationZone: 0.25,
                name: "Territory",
                pointSize: "11 pt",
                properties: "Territory",
                spaceBefore: '0.125"',
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Showrooms")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Showrooms"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Showrooms").paragraphStyles.item("showroom name");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Showrooms").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                fontStyle: "Bold",


                hyphenationZone: 0.25,
                keepLinesTogether: true,
                keepWithPrevious: true,
                name: "showroom name",
                pointSize: "10 pt",
                properties: "showroom name",
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Showrooms")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Showrooms"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Showrooms").paragraphStyles.item("address");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Showrooms").paragraphStyles.add({
                appliedFont: "Optima LT Std",


                hyphenationZone: 0.25,
                keepLinesTogether: true,
                keepWithPrevious: true,
                name: "address",
                pointSize: "10 pt",
                properties: "address",
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Showrooms")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Showrooms"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Showrooms").paragraphStyles.item("price list header");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Showrooms").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                justification: 1667591796,
                leading: 11,
                name: "price list header",
                properties: "price list header",
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Showrooms")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Showrooms"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Showrooms").paragraphStyles.item("section headers");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Showrooms").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                fontStyle: "Bold",
                name: "section headers",
                properties: "section headers",
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Showrooms")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Showrooms"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Showrooms").paragraphStyles.item("logo header");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Showrooms").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                justification: 1667591796,
                name: "logo header",
                pointSize: "60 pt",
                properties: "logo header",
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Showrooms")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Showrooms"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Showrooms").paragraphStyles.item("Corp Name");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Showrooms").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                capitalization: 1634493296,
                fontStyle: "Bold",


                hyphenationZone: 0.25,
                keepLinesTogether: true,
                keepWithPrevious: true,
                name: "Corp Name",
                pointSize: "10 pt",
                properties: "Corp Name",
                spanColumnType: 1936745326,
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Showrooms")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Showrooms"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Showrooms").paragraphStyles.item("Corp Address");
            myParagraphStyle.name;
        } catch (myError) {
            doc.paragraphStyleGroups.itemByName("Showrooms").paragraphStyles.add({
                appliedFont: "Optima LT Std",


                hyphenationZone: 0.25,
                keepLinesTogether: true,
                keepWithPrevious: true,
                name: "Corp Address",
                pointSize: "10 pt",
                properties: "Corp Address",
                spanColumnType: 1936745326,
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };

    */

    try {
        var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Main Pages")
        myParagraphStyleGroup.name
    } catch (myError) {
        doc.paragraphStyleGroups.add({
            name: "Main Pages"
        });
    }
    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.item("Page Number");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.add({
            appliedFont: "Optima LT Std",
            justification: 1633772147,
            name: "Page Number",
            fillColor: "Black",
            properties: "Page Number",
            tabList: [],
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };



    try {
        var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Main Pages")
        myParagraphStyleGroup.name
    } catch (myError) {
        doc.paragraphStyleGroups.add({
            name: "Main Pages"
        });
    }
    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.item("Pattern");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.add({
            appliedFont: "Optima LT Std",
            capitalization: 1634493296,
            fillColor: "Black",
            fontStyle: "Bold",
            hyphenation: false,
            keepAllLinesTogether: true,
            keepLinesTogether: true,
            keepWithPrevious: false,
            name: "Pattern",
            pointSize: "10 pt",
            properties: "Pattern",
            tabList: [],
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };



    try {
        var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Main Pages")
        myParagraphStyleGroup.name
    } catch (myError) {
        doc.paragraphStyleGroups.add({
            name: "Main Pages"
        });
    }
    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.item("Price");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.add({
            appliedFont: "Optima LT Std",
            capitalization: 1634493296,
            fillColor: "Black",
            fontStyle: "Bold",
            hyphenation: false,
            justification: 1919379572,
            keepAllLinesTogether: true,
            keepLinesTogether: true,
            keepWithPrevious: true,
            name: "Price",
            pointSize: "10 pt",
            properties: "Price",
            tabList: [],
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };



    try {
        var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Main Pages")
        myParagraphStyleGroup.name
    } catch (myError) {
        doc.paragraphStyleGroups.add({
            name: "Main Pages"
        });
    }
    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.item("Designer");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.add({
            appliedFont: "Optima LT Std",
            capitalization: 1634493296,
            fillColor: "Paper",
            fontStyle: "Roman",
            hyphenation: false,
            keepAllLinesTogether: true,
            keepLinesTogether: true,
            keepWithPrevious: true,

            name: "Designer",
            pointSize: "0.1 pt",
            properties: "Designer",
            tabList: [],
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };



    try {
        var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Main Pages")
        myParagraphStyleGroup.name
    } catch (myError) {
        doc.paragraphStyleGroups.add({
            name: "Main Pages"
        });
    }
    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.item("SKUs");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.add({
            appliedFont: "Optima LT Std",
            fillColor: "Black",
            hyphenation: false,
            keepAllLinesTogether: true,
            keepLinesTogether: true,
            keepWithPrevious: true,
            name: "SKUs",
            pointSize: "8 pt",
            properties: "SKUs",
            spaceBefore: '0.13"',
            tabList: [],
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };
    myParagraphStyle.tabStops.add({
        alignment: TabStopAlignment.LEFT_ALIGN,
        leader: "",
        position: '0.75"'
    });


    try {
        var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Main Pages")
        myParagraphStyleGroup.name
    } catch (myError) {
        doc.paragraphStyleGroups.add({
            name: "Main Pages"
        });
    }
    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.item("Specs1");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.add({
            appliedFont: "Optima LT Std",
            fillColor: "Black",
            firstLineIndent: '-0.75"',
            fontStyle: "Roman",
            hyphenation: false,
            keepAllLinesTogether: true,
            keepLinesTogether: true,
            keepWithPrevious: true,
            leftIndent: '0.75"',
            name: "Specs1",
            pointSize: "8 pt",
            properties: "Specs1",
            spaceBefore: '0.255"',
            tabList: [],
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };
    myParagraphStyle.tabStops.add({
        alignment: TabStopAlignment.LEFT_ALIGN,
        leader: "",
        position: '0.75"'
    });


    try {
        var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Main Pages")
        myParagraphStyleGroup.name
    } catch (myError) {
        doc.paragraphStyleGroups.add({
            name: "Main Pages"
        });
    }
    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.item("Specs2");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.add({
            appliedFont: "Optima LT Std",
            fillColor: "Black",
            fontStyle: "Roman",
            hyphenation: false,
            keepAllLinesTogether: true,
            keepLinesTogether: true,
            keepWithPrevious: true,
            name: "Specs2",
            pointSize: "8 pt",
            properties: "Specs2",
            spaceAfter: '0.4"',
            tabList: [],
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };
    myParagraphStyle.tabStops.add({
        alignment: TabStopAlignment.LEFT_ALIGN,
        leader: "",
        position: '0.75"'
    });

    try {
        var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Main Pages")
        myParagraphStyleGroup.name
    } catch (myError) {
        doc.paragraphStyleGroups.add({
            name: "Main Pages"
        });
    }
    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.item("Specs2s");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.add({
            appliedFont: "Optima LT Std",
            fillColor: "Black",
            fontStyle: "Roman",
            hyphenation: false,
            keepAllLinesTogether: true,
            keepLinesTogether: true,
            keepWithPrevious: true,
            name: "Specs2s",
            pointSize: "8 pt",
            properties: "Specs2s",
            spaceAfter: '0"',
            tabList: [],
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };
    myParagraphStyle.tabStops.add({
        alignment: TabStopAlignment.LEFT_ALIGN,
        leader: "",
        position: '0.75"'
    });

    try {
        var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Main Pages")
        myParagraphStyleGroup.name
    } catch (myError) {
        doc.paragraphStyleGroups.add({
            name: "Main Pages"
        });
    }

    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.item("Sunbrella");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyleGroups.itemByName("Main Pages").paragraphStyles.add({
            appliedFont: "Optima LT Std",
            fillColor: "Black",
            fontStyle: "Roman",
            hyphenation: false,
            keepAllLinesTogether: true,
            keepLinesTogether: true,
            keepWithPrevious: true,
            name: "Sunbrella",
            pointSize: "8 pt",
            properties: "Sunbrella",
            spaceBefore: '0.09"',
            spaceAfter: '0.4"',
            tabList: [],
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };
    myParagraphStyle.tabStops.add({
        alignment: TabStopAlignment.LEFT_ALIGN,
        leader: "",
        position: '0.75"'
    });

    /*
        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Glossary")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Glossary"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Glossary").paragraphStyles.item("Glossary Main Body");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Glossary").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                firstLineIndent: '-1.5"',
                hyphenation: false,
                keepAllLinesTogether: true,
                keepLinesTogether: true,
                kerningMethod: "Optical",
                leading: 11,
                leftIndent: '1.5"',
                name: "Glossary Main Body",
                pointSize: "10 pt",
                properties: "Glossary Main Body",
                spaceAfter: '0.15"',
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Testing Glossary")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Testing Glossary"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Testing Glossary").paragraphStyles.item("glossary header");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Testing Glossary").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                capitalization: 1634493296,
                fontStyle: "Bold",
                hyphenation: false,
                name: "glossary header",
                properties: "glossary header",
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Testing Glossary")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Testing Glossary"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Testing Glossary").paragraphStyles.item("testing name");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Testing Glossary").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                fontStyle: "Bold",
                hyphenation: false,
                name: "testing name",
                pointSize: "10 pt",
                properties: "testing name",
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };



        try {
            var myParagraphStyleGroup = doc.paragraphStyleGroups.itemByName("Testing Glossary")
            myParagraphStyleGroup.name
        } catch (myError) {
            doc.paragraphStyleGroups.add({
                name: "Testing Glossary"
            });
        }
        // try paragraph style and create if does not exist =========================
        try {
            var myParagraphStyle = doc.paragraphStyleGroups.itemByName("Testing Glossary").paragraphStyles.item("testing body");
            myParagraphStyle.name;
        } catch (myError) {

            doc.paragraphStyleGroups.itemByName("Testing Glossary").paragraphStyles.add({
                appliedFont: "Optima LT Std",
                hyphenation: false,
                name: "testing body",
                pointSize: "10 pt",
                properties: "testing body",
                tabList: [],
                bunriKinshi: true,
                gradientFillStart: [0, 0],
                gradientStrokeStart: [0, 0],
                previewColor: 1851876449,
            });
        };
    

    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyles.item("Top Header");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyles.add({
            appliedFont: "Optima LT Std",
            capitalization: 1634493296,
            fontStyle: "Bold",
            hyphenation: false,
            justification: 1667591796,
            name: "Top Header",
            properties: "Top Header",
            tabList: [],
            bunriKinshi: true,
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };

    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyles.item("Top Header Centered");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyles.add({
            appliedFont: "Optima LT Std",
            capitalization: 1634493296,
            fontStyle: "Bold",
            justification: 1667591796,
            name: "Top Header Centered",
            properties: "Top Header Centered",
            tabList: [],
            bunriKinshi: true,
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };

    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyles.item("Divider");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyles.add({
            appliedFont: "Optima LT Std",
            capitalization: 1634493296,
            fontStyle: "Roman",
            justification: 1667591796,
            name: "Divider",
            properties: "Divider",
            tabList: [],
            bunriKinshi: true,
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };

    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyles.item("Back Cover");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyles.add({
            appliedFont: "Optima LT Std",
            fillColor: "Paper",
            fontStyle: "Roman",
            justification: 1667591796,
            name: "Back Cover",
            pointSize: "10 pt",
            properties: "Back Cover",
            tabList: [],
            bunriKinshi: true,
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };

    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyles.item("Normal");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyles.add({
            appliedFont: "Optima LT Std",


            hyphenation: false,
            name: "Normal",
            properties: "Normal",
            tabList: [],
            bunriKinshi: true,
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };

    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyles.item("Main Body");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyles.add({
            appliedFont: "Optima LT Std",
            fontStyle: "Roman",
            hyphenation: false,
            justification: 1818915700,
            leftIndent: '0.5"',
            name: "Main Body",
            pointSize: "8 pt",
            properties: "Main Body",
            tabList: [],
            bunriKinshi: true,
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };

    // try paragraph style and create if does not exist =========================
    try {
        var myParagraphStyle = doc.paragraphStyles.item("TOC Body");
        myParagraphStyle.name;
    } catch (myError) {

        doc.paragraphStyles.add({
            appliedFont: "Optima LT Std",
            capitalization: 1634493296,
            fontStyle: "Roman",
            hyphenation: false,
            keepAllLinesTogether: true,
            keepLinesTogether: true,
            name: "TOC Body",
            pointSize: "10 pt",
            properties: "TOC Body",
            ruleBelowLineWeight: "0.25 pt",
            ruleBelowOffset: "0.025 pt",
            spaceAfter: '0.2"',
            tabList: [],
            bunriKinshi: true,
            gradientFillStart: [0, 0],
            gradientStrokeStart: [0, 0],
            previewColor: 1851876449,
        });
    };

*/


    // restore original measurement units
    with (doc.viewPreferences) {
        horizontalMeasurementUnits = ph;
        verticalMeasurementUnits = pv;
    };
}
